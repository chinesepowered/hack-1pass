// Boots Secret Santa.
//   pnpm demo   -> everything runs locally with a demo vault and a demo bot standing in for Grok Bot
//   pnpm start  -> live mode: real 1Password (desktop app or service account) and your real Grok Bot

import type { Server } from "node:http";
import type express from "express";
import { buildConfig, type Config, type Resolver } from "./config.js";
import { Dispatcher } from "./dispatch.js";
import { EventBus } from "./events.js";
import { GrokClient } from "./grok.js";
import { buildApp } from "./http/app.js";
import { generate, OnePasswordVault, type VaultPort } from "./onepassword.js";
import { SecretSanta } from "./service.js";
import { defaultSleighs } from "./sleighs.js";
import { Store } from "./store.js";
import type { Mode } from "./types.js";
import { DemoBot } from "./demo/bot.js";
import { scenarioRouter } from "./demo/scenario.js";
import { buildInitialState } from "./demo/seed.js";
import { DemoSites } from "./demo/sites.js";
import { DemoVault } from "./demo/vault.js";

export interface Booted {
  app: express.Express;
  santa: SecretSanta;
  bus: EventBus;
  config: Config;
  demo?: { vault: DemoVault; sites: DemoSites; bot: DemoBot; reset: () => void };
  listen(): Promise<Server>;
}

const SNOWPOST_USER = "northpolebakery";
const ELFMART_USER = "orders@northpolebakery.example";

export async function boot(opts: { mode: Mode; env?: NodeJS.ProcessEnv; pace?: number }): Promise<Booted> {
  const env = opts.env ?? process.env;
  const mode = opts.mode;

  let op: OnePasswordVault | null = null;
  if (mode === "live") {
    op = await OnePasswordVault.connect({
      account: env.OP_ACCOUNT?.trim() || undefined,
      serviceAccountToken: env.OP_SERVICE_ACCOUNT_TOKEN?.trim() || undefined,
    });
  }
  const resolve: Resolver = async (v) => {
    const s = v?.trim();
    if (!s) return undefined;
    if (s.startsWith("op://")) return op ? (await op.resolve(s)).trim() : undefined;
    return s;
  };
  const config = await buildConfig({ mode, env, resolve, makeToken: generate.token });
  const bus = new EventBus();
  const grok = config.xai ? new GrokClient(config.xai.apiKey, config.xai.model) : null;
  const dispatcher = new Dispatcher(
    config.routine ? { ...config.routine, label: mode === "demo" ? "demo bot (stands in for Grok Bot)" : "Grok Bot routine" } : null,
  );

  if (mode === "demo") {
    const vault = new DemoVault(config.publicUrl);
    const sites = new DemoSites({
      snowpost: () => vault.credentialsFor("Snowpost"),
      elfmart: () => vault.credentialsFor("Elfmart Wholesale"),
    });
    const seed = () => {
      vault.reset();
      const sleighs = defaultSleighs(config.publicUrl);
      const logins = {
        snowpost: vault.add("Snowpost", `${config.publicUrl}/demo/snowpost/login`, SNOWPOST_USER),
        elfmart: vault.add("Elfmart Wholesale", `${config.publicUrl}/demo/elfmart/login`, ELFMART_USER),
      };
      for (const s of sleighs) {
        const l = logins[s.id as keyof typeof logins];
        if (l) s.login = { vaultId: l.vaultId, itemId: l.itemId, title: l.title, vaultName: l.vaultName, vaultIsPersonal: true, updatedAt: l.updatedAt };
      }
      const { state, historyPosts } = buildInitialState({ owner: config.owner, sleighs, elves: true, history: true, publicUrl: config.publicUrl, botLabel: "demo bot" });
      sites.reset(historyPosts);
      return state;
    };
    const store = new Store(null, seed);
    const santa = new SecretSanta({ store, vault, bus, dispatcher, grok, mode, publicUrl: config.publicUrl, tag: config.tag });
    const bot = new DemoBot({
      localUrl: config.localUrl,
      mcpToken: config.mcpToken,
      webhookKey: config.routine!.key,
      vault,
      pace: opts.pace ?? Number(env.SECRETSANTA_DEMO_PACE ?? 1),
    });
    const reset = () => {
      store.state = seed();
      bus.publish("state", { reset: true });
    };
    const app = buildApp({ santa, bus, config, demoRouters: [sites.router(), bot.router(), scenarioRouter({ santa, vault, sites, reset })] });
    return { app, santa, bus, config, demo: { vault, sites, bot, reset }, listen: () => listen(app, config) };
  }

  // ── live ──
  const vault: VaultPort = op!;
  const sitePw = {
    snowpost: config.sitePasswords.snowpost ?? generate.sitePassword(),
    elfmart: config.sitePasswords.elfmart ?? generate.sitePassword(),
  };
  if (!config.sitePasswords.snowpost || !config.sitePasswords.elfmart) {
    console.warn(
      `[secret-santa] SNOWPOST_PASSWORD / ELFMART_PASSWORD are not set, so the demo sites got fresh passwords from 1Password's generator.\n` +
        `             Save them as Login items in your Private vault (tag: ${config.tag}) and point the env vars at them:\n` +
        `             Snowpost           user ${SNOWPOST_USER}   password ${config.sitePasswords.snowpost ? "(from 1Password)" : sitePw.snowpost}\n` +
        `             Elfmart Wholesale  user ${ELFMART_USER}   password ${config.sitePasswords.elfmart ? "(from 1Password)" : sitePw.elfmart}`,
    );
  }
  const sites = new DemoSites({
    snowpost: () => ({ username: SNOWPOST_USER, password: sitePw.snowpost }),
    elfmart: () => ({ username: ELFMART_USER, password: sitePw.elfmart }),
  });
  const store = new Store(config.dataFile, () =>
    buildInitialState({
      owner: config.owner,
      sleighs: defaultSleighs(config.publicUrl),
      elves: env.SECRETSANTA_SEED_ELVES !== "0",
      history: false,
      publicUrl: config.publicUrl,
    }).state,
  );
  const santa = new SecretSanta({ store, vault, bus, dispatcher, grok, mode, publicUrl: config.publicUrl, tag: config.tag });
  try {
    const r = await santa.syncCatalog();
    for (const w of r.warnings) console.warn(`[secret-santa] ${w}`);
  } catch (err) {
    console.warn(`[secret-santa] Couldn't sync with 1Password yet: ${err instanceof Error ? err.message : err}`);
  }
  const app = buildApp({ santa, bus, config, demoRouters: [sites.router()] });
  return { app, santa, bus, config, listen: () => listen(app, config) };
}

function listen(app: express.Express, config: Config): Promise<Server> {
  return new Promise((resolveListen) => {
    const server = app.listen(config.port, () => resolveListen(server));
  });
}

function banner(b: Booted): void {
  const { config } = b;
  const u = config.publicUrl;
  const lines = [
    "",
    "  🛷  Secret Santa — share access, not passwords",
    `      mode: ${config.mode === "demo" ? "DEMO (demo vault + demo bot standing in for Grok Bot)" : "LIVE"}`,
    "",
    `  Owner dashboard   ${u}/workshop`,
    config.mode === "demo" ? `  Elf portal        ${u}/elf?as=dasher   (also comet, cupid)` : `  Elf portal        ${u}/elf  (invite links come from the dashboard)`,
    config.mode === "demo" ? `  Demo stage        ${u}/stage` : "",
    `  Demo sites        ${u}/demo/snowpost   ${u}/demo/elfmart`,
    `  MCP endpoint      ${u}/mcp   (Authorization: Bearer <SECRETSANTA_MCP_TOKEN>)`,
    `  1Password         ${b.santa.vaultLabel}`,
    `  Grok Bot routine  ${config.routine ? (config.mode === "demo" ? "demo bot" : config.routine.url) : "not configured (set GROK_ROUTINE_WEBHOOK_URL)"}`,
    `  Grok API          ${config.xai ? config.xai.model : "off (set XAI_API_KEY to add Grok screening)"}`,
  ].filter(Boolean);
  if (config.mode === "demo") lines.push("", `  Demo MCP token    ${config.mcpToken}`);
  if (config.mode === "live" && config.generated.length) {
    lines.push(
      "",
      `  ⚠️  Generated for this run only: ${config.generated.join(", ")}.`,
      "      Save them in 1Password and reference them from .env with op:// so they survive restarts.",
    );
    if (config.generated.includes("SECRETSANTA_OWNER_KEY")) lines.push(`      Owner key: ${config.ownerKey}`);
    if (config.generated.includes("SECRETSANTA_MCP_TOKEN")) lines.push(`      MCP token: ${config.mcpToken}`);
  }
  console.log(`${lines.join("\n")}\n`);
}

async function main(): Promise<void> {
  try {
    process.loadEnvFile(".env");
  } catch {
    // no .env file: fine
  }
  const mode: Mode = process.argv.includes("--demo") ? "demo" : "live";
  const b = await boot({ mode });
  await b.listen();
  banner(b);
}

const isEntry = process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href;
if (isEntry) {
  main().catch((err) => {
    console.error(`[secret-santa] ${err instanceof Error ? err.message : err}`);
    process.exit(1);
  });
}
