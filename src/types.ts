// Domain model for Secret Santa.
//
// Vocabulary (the Christmas skin over a real access-control product):
//   sleigh  = a shared account (a website login that lives in 1Password)
//   elf     = a team member who may ask for actions on a sleigh
//   run     = one request from an elf, from policy check to the Bot's result
//   Santa   = the owner's Grok Bot, the only one who ever "drives" a sleigh
//
// Nothing in this file ever holds a password. Logins are referenced by 1Password IDs only.

export type Mode = "live" | "demo";

export interface ActionParam {
  name: string;
  label: string;
  kind: "text" | "longtext" | "number" | "choice";
  required?: boolean;
  maxLength?: number;
  min?: number;
  max?: number;
  /** For kind "choice": value -> display label. */
  choices?: Record<string, string>;
  placeholder?: string;
}

export type ApprovalRule =
  | { kind: "auto" }
  | { kind: "owner"; reason?: string }
  | { kind: "ownerAbove"; amount: number; currency: string };

export interface Pricing {
  choiceParam: string;
  qtyParam: string;
  /** choice value -> unit price */
  prices: Record<string, number>;
  currency: string;
}

export interface ActionTemplate {
  id: string;
  label: string;
  /** Shown to elves. */
  description: string;
  /**
   * Exact steps for the Bot. Refers to values as data.<param> so that member-supplied text is
   * always passed as data, never spliced into the instructions.
   */
  botSteps: string[];
  params: ActionParam[];
  approval: ApprovalRule;
  pricing?: Pricing;
}

/** A reference to a 1Password Login item. IDs and titles only; never a secret value. */
export interface LoginRef {
  vaultId: string;
  itemId: string;
  title: string;
  vaultName: string;
  /** Grok Bot can only sign in with logins from the Personal (Private on Family) vault. */
  vaultIsPersonal: boolean;
  /** 1Password item updatedAt when we last looked. Used to notice a rotation without reading secrets. */
  updatedAt?: string;
}

export interface Sleigh {
  id: string;
  name: string;
  handle?: string;
  kind: string;
  icon: string;
  siteUrl: string;
  login: LoginRef;
  actions: ActionTemplate[];
  /** Things the Bot must never do on this site, whoever asks. */
  neverAllowed: string[];
  status: "active" | "paused";
  needsRotation?: { reason: string; since: string; itemUpdatedAt?: string };
}

export interface Grant {
  sleighId: string;
  actions: string[];
  /** ISO date-time after which the grant no longer works (seasonal elves). */
  until?: string;
}

export interface Elf {
  id: string;
  name: string;
  email: string;
  role: string;
  color: string;
  /** sha256 of the elf pass. The pass itself is shown once, at invite time. */
  passHash: string;
  grants: Grant[];
  createdAt: string;
  removedAt?: string;
  removedBy?: string;
  removedReason?: string;
}

export type RunStatus =
  | "denied"
  | "blocked"
  | "awaiting_approval"
  | "approved"
  | "in_progress"
  | "done"
  | "failed"
  | "needs_human"
  | "rejected"
  | "cancelled";

export type Verdict = "allow" | "review" | "block";

export interface Screening {
  verdict: Verdict;
  reasons: string[];
  engine: "grok" | "heuristic" | "grok+heuristic";
  model?: string;
}

export interface RunResult {
  outcome: "done" | "failed" | "needs_human";
  summary: string;
  evidenceUrl?: string;
  at: string;
}

export interface BreakGlass {
  at: string;
  by: string;
  recipient: string;
  expiresAt: string;
  /** Kept server-side only so the elf portal can show it to that elf. Never sent to the Bot. */
  link: string;
}

export interface Run {
  id: string;
  elfId: string;
  sleighId: string;
  actionId: string;
  params: Record<string, string | number>;
  estimatedTotal?: number;
  currency?: string;
  status: RunStatus;
  denialReason?: string;
  screening?: Screening;
  approval: {
    required: boolean;
    reason?: string;
    decidedBy?: string;
    decidedAt?: string;
    via?: "dashboard" | "grok-bot" | "policy";
  };
  dispatches: Array<{ at: string; event: string; ok: boolean; target: string; error?: string }>;
  claimedAt?: string;
  progress: Array<{ at: string; step: string }>;
  result?: RunResult;
  breakGlass?: BreakGlass;
  createdAt: string;
  updatedAt: string;
}

export interface AuditEntry {
  seq: number;
  at: string;
  actor: string;
  action: string;
  runId?: string;
  detail: string;
  prevHash: string;
  hash: string;
}

export type Tone = "info" | "good" | "warn" | "bad" | "bot" | "onepassword";

export interface Activity {
  id: number;
  at: string;
  actor: string;
  icon: string;
  text: string;
  tone: Tone;
  runId?: string;
}

export interface OwnerProfile {
  name: string;
  org: string;
  botName: string;
}

export interface State {
  version: 1;
  owner: OwnerProfile;
  sleighs: Sleigh[];
  elves: Elf[];
  runs: Run[];
  audit: AuditEntry[];
  activity: Activity[];
  counters: { run: number; activity: number; rotationsAvoided: number; spareKeys: number };
}

/** What the Bot receives from secretsanta_get_task. Everything it needs, nothing secret. */
export interface BotTask {
  run_id: string;
  requested_by: string;
  sleigh: string;
  site_url: string;
  sign_in: {
    method: "1Password";
    onepassword_item: string;
    onepassword_vault: string;
    rule: string;
  };
  action: string;
  steps: string[];
  data: Record<string, string | number>;
  never: string[];
  when_done: string;
}
