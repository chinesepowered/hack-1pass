import type { Mode } from "./types.js";

export interface Config {
  mode: Mode;
  port: number;
  publicUrl: string;
  /** Loopback base URL for in-process calls (demo bot, demo dispatch). */
  localUrl: string;
  tag: string;
  ownerKey: string;
  mcpToken: string;
  sessionSecret: string;
  routine: { url: string; key: string } | null;
  xai: { apiKey: string; model: string } | null;
  owner: { name: string; org: string; botName: string };
  sitePasswords: { snowpost?: string; elfmart?: string };
  dataFile: string | null;
  secureCookies: boolean;
  generated: string[];
}

export type Resolver = (value: string | undefined) => Promise<string | undefined>;

/**
 * Builds the runtime config. Every value may be an op:// secret reference; `resolve` turns those
 * into values with the 1Password SDK (live mode) so .env never has to contain a plaintext secret.
 */
export async function buildConfig(opts: {
  mode: Mode;
  env: NodeJS.ProcessEnv;
  resolve: Resolver;
  makeToken: () => string;
}): Promise<Config> {
  const { env, resolve, makeToken, mode } = opts;
  const port = Number(env.PORT ?? 8787);
  const localUrl = `http://127.0.0.1:${port}`;
  const publicUrl = (env.PUBLIC_URL?.trim() || `http://localhost:${port}`).replace(/\/+$/, "");
  const generated: string[] = [];

  const secret = async (name: string): Promise<string> => {
    const v = await resolve(env[name]);
    if (v && v.trim()) return v.trim();
    generated.push(name);
    return makeToken();
  };

  const ownerKey = await secret("SECRETSANTA_OWNER_KEY");
  const mcpToken = await secret("SECRETSANTA_MCP_TOKEN");
  const sessionSecret = await secret("SECRETSANTA_SESSION_SECRET");

  let routine: Config["routine"] = null;
  if (mode === "demo") {
    routine = { url: `${localUrl}/demo/bot/webhook`, key: makeToken() };
  } else if (env.GROK_ROUTINE_WEBHOOK_URL?.trim()) {
    const key = await resolve(env.GROK_ROUTINE_WEBHOOK_KEY);
    if (key) routine = { url: env.GROK_ROUTINE_WEBHOOK_URL.trim(), key };
  }

  const xaiKey = await resolve(env.XAI_API_KEY);
  const xai = xaiKey ? { apiKey: xaiKey, model: env.XAI_MODEL?.trim() || "grok-4.7" } : null;

  return {
    mode,
    port,
    publicUrl,
    localUrl,
    tag: env.SECRETSANTA_TAG?.trim() || "secret-santa",
    ownerKey,
    mcpToken,
    sessionSecret,
    routine,
    xai,
    owner: {
      name: env.SECRETSANTA_OWNER_NAME?.trim() || "Mrs. Claus",
      org: env.SECRETSANTA_ORG?.trim() || "North Pole Bakery",
      botName: env.SECRETSANTA_BOT_NAME?.trim() || "Santa",
    },
    sitePasswords: {
      snowpost: await resolve(env.SNOWPOST_PASSWORD),
      elfmart: await resolve(env.ELFMART_PASSWORD),
    },
    dataFile: mode === "demo" ? null : env.SECRETSANTA_DATA_FILE?.trim() || "data/state.json",
    secureCookies: publicUrl.startsWith("https://"),
    generated,
  };
}
