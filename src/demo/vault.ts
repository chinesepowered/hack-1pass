// Demo stand-in for 1Password, used by `pnpm demo` so the whole flow runs with no accounts.
// Passwords are still made by 1Password's real generator (the SDK works offline for that).
// fill() simulates what Grok Bot's 1Password connection does in live mode: put a login into the
// Bot's browser. Only the demo bot calls it.

import { generate, type DelegableLogin, type SpareKey, type VaultPort } from "../onepassword.js";
import { nowIso, randomToken, slug } from "../util.js";

interface DemoLogin {
  login: DelegableLogin;
  username: string;
  password: string;
}

interface DemoShare {
  itemId: string;
  email: string;
  expiresAt: number;
  opened: boolean;
}

export class DemoVault implements VaultPort {
  readonly kind = "demo" as const;
  readonly label = "Demo vault (stands in for 1Password)";
  private logins: DemoLogin[] = [];
  private shares = new Map<string, DemoShare>();

  constructor(private readonly publicUrl: string) {}

  reset(): void {
    this.logins = [];
    this.shares.clear();
  }

  add(title: string, url: string, username: string): DelegableLogin {
    const login: DelegableLogin = {
      vaultId: "demo-private",
      itemId: `demo-${slug(title)}`,
      title,
      vaultName: "Private",
      vaultIsPersonal: true,
      urls: [url],
      tags: ["secret-santa"],
      updatedAt: nowIso(),
    };
    this.logins.push({ login, username, password: generate.sitePassword() });
    return login;
  }

  async listDelegableLogins(tag: string): Promise<DelegableLogin[]> {
    return this.logins.filter((l) => l.login.tags.includes(tag)).map((l) => ({ ...l.login }));
  }

  async createSpareKey(login: { vaultId: string; itemId: string }, email: string): Promise<SpareKey> {
    if (!this.logins.some((l) => l.login.itemId === login.itemId)) throw new Error("Unknown login in the demo vault.");
    const id = randomToken(12);
    const expiresAt = Date.now() + 60 * 60 * 1000;
    this.shares.set(id, { itemId: login.itemId, email: email.toLowerCase(), expiresAt, opened: false });
    return { url: `${this.publicUrl}/demo/share/${id}`, expiresAt: new Date(expiresAt).toISOString(), recipient: email };
  }

  /** Simulated 1Password autofill into the Bot's browser. */
  fill(title: string): { username: string; password: string } | undefined {
    const l = this.logins.find((x) => x.login.title.toLowerCase() === title.toLowerCase());
    return l ? { username: l.username, password: l.password } : undefined;
  }

  /** What the demo sites check a sign-in against. */
  credentialsFor(title: string): { username: string; password: string } | undefined {
    return this.fill(title);
  }

  /** The one-time spare-key page: opens once, only for the right email, only within the hour. */
  openShare(
    id: string,
    email: string,
  ): { ok: true; title: string; username: string; password: string; url: string } | { ok: false; reason: string } {
    const share = this.shares.get(id);
    if (!share) return { ok: false, reason: "This link doesn't exist." };
    if (share.opened) return { ok: false, reason: "This link was already opened. It only works once." };
    if (Date.now() > share.expiresAt) return { ok: false, reason: "This link expired." };
    if (email.trim().toLowerCase() !== share.email) return { ok: false, reason: "This link was shared with a different email address." };
    const l = this.logins.find((x) => x.login.itemId === share.itemId);
    if (!l) return { ok: false, reason: "The login no longer exists." };
    share.opened = true;
    return { ok: true, title: l.login.title, username: l.username, password: l.password, url: l.login.urls[0] ?? "" };
  }

  shareStatus(id: string): { exists: boolean; opened: boolean; expired: boolean; maskedEmail: string } {
    const s = this.shares.get(id);
    if (!s) return { exists: false, opened: false, expired: false, maskedEmail: "" };
    const [user, domain] = s.email.split("@");
    return {
      exists: true,
      opened: s.opened,
      expired: Date.now() > s.expiresAt,
      maskedEmail: `${user?.slice(0, 1)}•••@${domain}`,
    };
  }

  /** Simulates the owner changing the password in 1Password (new value, new updatedAt). */
  rotate(title: string): DelegableLogin | undefined {
    const l = this.logins.find((x) => x.login.title.toLowerCase() === title.toLowerCase());
    if (!l) return undefined;
    l.password = generate.sitePassword();
    l.login.updatedAt = new Date(Date.now() + 1000).toISOString();
    return { ...l.login };
  }
}
