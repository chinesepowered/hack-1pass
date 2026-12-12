// 1Password integration.
//
// Secret Santa is deliberately boring about secrets: the only 1Password calls that ever touch a
// password are (a) resolving Secret Santa' OWN config secrets from op:// references at boot, and
// (b) a spare key, which the owner triggers on purpose and which 1Password turns into a one-time,
// email-locked, one-hour share link. Everything else is metadata:
//
//   vaults.list + items.list      -> which logins are tagged "secret-santa" (titles, URLs, vault, updatedAt)
//   Secrets.generatePassword      -> elf passes and service tokens, made by 1Password's generator
//   items.shares.*                -> the spare key (one-time link, only for the elf's email, 1 hour)
//   secrets.resolve               -> op:// references in .env, so no plaintext secrets on disk
//
// The actual sign-in to a website happens inside Grok Bot through its own 1Password connection.
// Neither Secret Santa nor the model ever sees that password.

import {
  AllowedRecipientType,
  DesktopAuth,
  ItemCategory,
  ItemShareDuration,
  Secrets,
  SeparatorType,
  VaultType,
  WordListType,
  createClient,
  type Client,
} from "@1password/sdk";

export type VaultKind = "desktop-app" | "service-account" | "demo";

export interface DelegableLogin {
  vaultId: string;
  itemId: string;
  title: string;
  vaultName: string;
  vaultIsPersonal: boolean;
  urls: string[];
  tags: string[];
  updatedAt: string;
}

export interface SpareKey {
  url: string;
  expiresAt: string;
  recipient: string;
}

export interface VaultPort {
  readonly kind: VaultKind;
  readonly label: string;
  /** Logins carrying the tag. Metadata only: no field values are read. */
  listDelegableLogins(tag: string): Promise<DelegableLogin[]>;
  /** One-time, email-locked, one-hour share link for a single login. */
  createSpareKey(login: { vaultId: string; itemId: string }, email: string): Promise<SpareKey>;
}

/** Secrets made by 1Password's own generator (works offline, no account needed). */
export const generate = {
  elfPass(): string {
    return Secrets.generatePassword({
      type: "Random",
      parameters: { length: 32, includeDigits: true, includeSymbols: false },
    }).password;
  },
  token(): string {
    return Secrets.generatePassword({
      type: "Random",
      parameters: { length: 48, includeDigits: true, includeSymbols: false },
    }).password;
  },
  sitePassword(): string {
    return Secrets.generatePassword({
      type: "Memorable",
      parameters: {
        separatorType: SeparatorType.Hyphens,
        capitalize: true,
        wordListType: WordListType.FullWords,
        wordCount: 4,
      },
    }).password;
  },
};

export class OnePasswordVault implements VaultPort {
  private constructor(
    private readonly client: Client,
    readonly kind: Exclude<VaultKind, "demo">,
    readonly label: string,
  ) {}

  static async connect(opts: { account?: string; serviceAccountToken?: string }): Promise<OnePasswordVault> {
    const base = { integrationName: "Secret Santa", integrationVersion: "v1.0.0" };
    if (opts.account) {
      const client = await createClient({ ...base, auth: new DesktopAuth(opts.account) });
      return new OnePasswordVault(client, "desktop-app", `1Password desktop app (${opts.account})`);
    }
    if (opts.serviceAccountToken) {
      const client = await createClient({ ...base, auth: opts.serviceAccountToken });
      return new OnePasswordVault(client, "service-account", "1Password service account");
    }
    throw new Error("Set OP_ACCOUNT (desktop app) or OP_SERVICE_ACCOUNT_TOKEN to connect to 1Password.");
  }

  /** Resolve an op:// secret reference (used only for Secret Santa' own configuration). */
  async resolve(reference: string): Promise<string> {
    return this.client.secrets.resolve(reference);
  }

  async listDelegableLogins(tag: string): Promise<DelegableLogin[]> {
    const wanted = tag.toLowerCase();
    const vaults = await this.client.vaults.list({ decryptDetails: true });
    const out: DelegableLogin[] = [];
    for (const vault of vaults) {
      let items;
      try {
        items = await this.client.items.list(vault.id, { type: "ByState", content: { active: true, archived: false } });
      } catch {
        continue; // a vault this identity can see but not list; skip it
      }
      for (const it of items) {
        if (it.category !== ItemCategory.Login) continue;
        if (!it.tags.some((t) => t.toLowerCase() === wanted)) continue;
        out.push({
          vaultId: vault.id,
          itemId: it.id,
          title: it.title,
          vaultName: vault.title || (vault.vaultType === VaultType.Personal ? "Personal" : "Vault"),
          vaultIsPersonal: vault.vaultType === VaultType.Personal,
          urls: it.websites.map((w) => w.url),
          tags: it.tags,
          updatedAt: new Date(it.updatedAt).toISOString(),
        });
      }
    }
    return out;
  }

  async createSpareKey(login: { vaultId: string; itemId: string }, email: string): Promise<SpareKey> {
    const policy = await this.client.items.shares.getAccountPolicy(login.vaultId, login.itemId);
    if (!policy.allowedRecipientTypes.includes(AllowedRecipientType.Email)) {
      // Fail closed: a spare key that anyone with the link could open is not a spare key.
      throw new Error("This 1Password account does not allow email-restricted share links, so no spare key was created.");
    }
    const recipients = await this.client.items.shares.validateRecipients(policy, [email]);
    if (recipients.length === 0) throw new Error(`1Password would not accept ${email} as a share recipient.`);
    // The share API needs the item object. It is held in memory for this call only and never logged or stored.
    const item = await this.client.items.get(login.vaultId, login.itemId);
    const url = await this.client.items.shares.create(item, policy, {
      recipients,
      expireAfter: ItemShareDuration.OneHour,
      oneTimeOnly: true,
    });
    return { url, expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(), recipient: email };
  }
}
