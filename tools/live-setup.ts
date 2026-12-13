// One-time setup for a live run with your real 1Password and Grok Bot.
//
//   pnpm exec tsx tools/live-setup.ts --account "<1Password account name>" --url https://<tunnel>.trycloudflare.com
//
// What it does, through the 1Password SDK with desktop-app auth (the 1Password app asks you to approve):
//   1. Finds your Personal/Private vault.
//   2. Creates the items Secret Santa needs, if they're missing:
//        Login "Snowpost"            username northpolebakery,                tag secret-santa, website <url>/demo/snowpost/login
//        Login "Elfmart Wholesale"   username orders@northpolebakery.example, tag secret-santa, website <url>/demo/elfmart/login
//        Secure note "Secret Santa"  owner key, mcp token, session secret, grok routine key
//      Every secret comes from 1Password's own generator and goes straight into the vault.
//      Nothing secret is printed or written to disk.
//   3. If the items already exist (a re-run after the tunnel URL changed), it only updates the
//      two logins' website URLs and the tag. Passwords and keys are never replaced.
//   4. Writes .env with op:// references only. An existing GROK_ROUTINE_WEBHOOK_URL is kept.

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import {
  AutofillBehavior,
  DesktopAuth,
  ItemCategory,
  ItemFieldType,
  Secrets,
  VaultType,
  createClient,
  type Client,
  type Item,
} from "@1password/sdk";

const TAG = "secret-santa";

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function readEnv(): Record<string, string> {
  if (!existsSync(".env")) return {};
  const out: Record<string, string> = {};
  for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) {
    const m = /^([A-Z0-9_]+)=(.*)$/.exec(line);
    if (m) out[m[1]] = m[2];
  }
  return out;
}

const secret = () =>
  Secrets.generatePassword({
    type: "Random",
    parameters: { includeDigits: true, includeSymbols: false, length: 40 },
  }).password;

const sitePassword = () =>
  Secrets.generatePassword({
    type: "Random",
    parameters: { includeDigits: true, includeSymbols: true, length: 24 },
  }).password;

async function findItem(client: Client, vaultId: string, title: string): Promise<Item | null> {
  const items = await client.items.list(vaultId, { type: "ByState", content: { active: true, archived: false } });
  const hit = items.find((i) => i.title === title);
  return hit ? client.items.get(vaultId, hit.id) : null;
}

async function ensureLogin(client: Client, vaultId: string, title: string, username: string, url: string): Promise<string> {
  const existing = await findItem(client, vaultId, title);
  const website = { url, label: "website", autofillBehavior: AutofillBehavior.AnywhereOnWebsite };
  if (!existing) {
    await client.items.create({
      category: ItemCategory.Login,
      vaultId,
      title,
      tags: [TAG],
      websites: [website],
      fields: [
        { id: "username", title: "username", fieldType: ItemFieldType.Text, value: username },
        { id: "password", title: "password", fieldType: ItemFieldType.Concealed, value: sitePassword() },
      ],
      notes: "Used by Secret Santa. Grok Bot signs in with this login; nobody on the team ever sees it.",
    });
    return "created";
  }
  const sameUrl = existing.websites.length === 1 && existing.websites[0]!.url === url;
  const tagged = existing.tags.includes(TAG);
  if (sameUrl && tagged) return "already set up";
  await client.items.put({ ...existing, websites: [website], tags: tagged ? existing.tags : [...existing.tags, TAG] });
  return sameUrl ? "tagged" : "website updated";
}

const KEY_FIELDS = ["owner key", "mcp token", "session secret", "grok routine key"];

async function ensureKeys(client: Client, vaultId: string): Promise<string> {
  const existing = await findItem(client, vaultId, "Secret Santa");
  const section = { id: "keys", title: "Keys" };
  const field = (title: string) => ({
    id: title.replace(/ /g, "_"),
    title,
    sectionId: section.id,
    fieldType: ItemFieldType.Concealed,
    value: secret(),
  });
  if (!existing) {
    await client.items.create({
      category: ItemCategory.SecureNote,
      vaultId,
      title: "Secret Santa",
      sections: [section],
      fields: KEY_FIELDS.map(field),
      notes:
        "Secret Santa's own keys. Sign in to the dashboard with the owner key. Paste the mcp token into the Grok Bot " +
        "connector as 'Authorization: Bearer <mcp token>'. Replace grok routine key with the key Grok Bot shows for the routine.",
    });
    return "created";
  }
  const missing = KEY_FIELDS.filter((t) => !existing.fields.some((f) => f.title === t));
  if (!missing.length) return "already set up";
  const sections = existing.sections.some((s) => s.id === section.id) ? existing.sections : [...existing.sections, section];
  await client.items.put({ ...existing, sections, fields: [...existing.fields, ...missing.map(field)] });
  return `added ${missing.join(", ")}`;
}

async function resolves(client: Client, ref: string): Promise<boolean> {
  try {
    return (await client.secrets.resolve(ref)).trim().length > 0; // the value itself is discarded
  } catch {
    return false;
  }
}

async function main() {
  const env = readEnv();
  const account = arg("account") ?? (env.OP_ACCOUNT || undefined);
  const url = (arg("url") ?? env.PUBLIC_URL ?? "").replace(/\/+$/, "");
  if (!account) throw new Error('Pass --account "<your 1Password account name>" (shown in the 1Password app).');
  if (!/^https:\/\//.test(url)) throw new Error("Pass --url https://<your tunnel URL>.");

  console.log("Connecting to the 1Password app. Approve Secret Santa there if it asks.");
  const client = await createClient({ integrationName: "Secret Santa setup", integrationVersion: "v1.0.0", auth: new DesktopAuth(account) });

  const vaults = await client.vaults.list({ decryptDetails: true });
  const personal = vaults.find((v) => v.vaultType === VaultType.Personal) ?? vaults.find((v) => /^(private|personal)$/i.test(v.title));
  if (!personal) throw new Error("No Personal/Private vault found. Grok Bot only signs in with logins from that vault.");
  const vault = personal.title || "Private";
  console.log(`Vault: ${vault}`);

  console.log(`  Snowpost: ${await ensureLogin(client, personal.id, "Snowpost", "northpolebakery", `${url}/demo/snowpost/login`)}`);
  console.log(
    `  Elfmart Wholesale: ${await ensureLogin(client, personal.id, "Elfmart Wholesale", "orders@northpolebakery.example", `${url}/demo/elfmart/login`)}`,
  );
  console.log(`  Secret Santa: ${await ensureKeys(client, personal.id)}`);

  const ref = (item: string, field: string) => `op://${vault}/${item}/${field}`;
  const refs = {
    SECRETSANTA_OWNER_KEY: ref("Secret Santa", "owner key"),
    SECRETSANTA_MCP_TOKEN: ref("Secret Santa", "mcp token"),
    SECRETSANTA_SESSION_SECRET: ref("Secret Santa", "session secret"),
    GROK_ROUTINE_WEBHOOK_KEY: ref("Secret Santa", "grok routine key"),
    SNOWPOST_PASSWORD: ref("Snowpost", "password"),
    ELFMART_PASSWORD: ref("Elfmart Wholesale", "password"),
  };
  for (const [name, r] of Object.entries(refs)) {
    if (!(await resolves(client, r))) throw new Error(`${name} (${r}) doesn't resolve. Check the item in 1Password.`);
  }
  // The xAI key is optional: only reference it if an item for it exists, or the server would fail to boot.
  const xaiRef = env.XAI_API_KEY?.startsWith("op://") ? env.XAI_API_KEY : ref("xAI", "credential");
  const xai = (await resolves(client, xaiRef)) ? xaiRef : "";
  console.log("All op:// references resolve.");

  const lines = [
    "# Written by tools/live-setup.ts. Only op:// references: no secret lives in this file.",
    `OP_ACCOUNT=${account}`,
    "OP_SERVICE_ACCOUNT_TOKEN=",
    `SECRETSANTA_TAG=${TAG}`,
    `PORT=${env.PORT || "8787"}`,
    `PUBLIC_URL=${url}`,
    ...Object.entries(refs)
      .filter(([k]) => k !== "GROK_ROUTINE_WEBHOOK_KEY")
      .map(([k, v]) => `${k}=${v}`),
    "",
    "# Paste the routine's webhook URL from Grok Bot here, and put its key into 'grok routine key' in 1Password.",
    `GROK_ROUTINE_WEBHOOK_URL=${env.GROK_ROUTINE_WEBHOOK_URL ?? ""}`,
    `GROK_ROUTINE_WEBHOOK_KEY=${refs.GROK_ROUTINE_WEBHOOK_KEY}`,
    "",
    "# Optional: Grok API for request screening. Add an 'xAI' item with a 'credential' field, then set this.",
    `XAI_API_KEY=${xai}`,
    `XAI_MODEL=${env.XAI_MODEL || "grok-4.7"}`,
    "",
  ];
  writeFileSync(".env", lines.join("\n"));
  console.log(`Wrote .env${xai ? "" : " (no xAI item found, so screening uses the built-in rules)"}.`);
}

main().catch((e) => {
  console.error(`Setup stopped: ${e instanceof Error ? e.message : String(e)}`);
  process.exit(1);
});
