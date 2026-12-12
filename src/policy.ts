// The policy engine: who may ask for what, on which sleigh, and when the owner must nod first.
// Pure functions, so they are easy to test and impossible for the Bot to talk its way around:
// the Bot never decides access. It only ever receives runs that already passed this check.

import type { ActionTemplate, Elf, Sleigh } from "./types.js";
import { money } from "./util.js";

export type DenialCode = "removed" | "paused" | "no_grant" | "expired" | "unknown_action" | "invalid_params";

export type PolicyResult =
  | { allowed: false; code: DenialCode; reason: string }
  | {
      allowed: true;
      action: ActionTemplate;
      params: Record<string, string | number>;
      requiresApproval: boolean;
      approvalReason?: string;
      estimatedTotal?: number;
      currency?: string;
    };

export interface PolicyInput {
  elf: Elf;
  sleigh: Sleigh;
  actionId: string;
  params: Record<string, unknown>;
  now: Date;
}

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

export function normalizeParams(
  action: ActionTemplate,
  raw: Record<string, unknown>,
): { ok: true; params: Record<string, string | number> } | { ok: false; reason: string } {
  const out: Record<string, string | number> = {};
  for (const p of action.params) {
    const v = raw[p.name];
    const empty = v === undefined || v === null || (typeof v === "string" && v.trim() === "");
    if (empty) {
      if (p.required) return { ok: false, reason: `"${p.label}" is required.` };
      continue;
    }
    if (p.kind === "number") {
      const n = typeof v === "number" ? v : Number(String(v).trim());
      if (!Number.isFinite(n) || !Number.isInteger(n)) return { ok: false, reason: `"${p.label}" must be a whole number.` };
      if (p.min !== undefined && n < p.min) return { ok: false, reason: `"${p.label}" must be at least ${p.min}.` };
      if (p.max !== undefined && n > p.max) return { ok: false, reason: `"${p.label}" must be at most ${p.max}.` };
      out[p.name] = n;
    } else if (p.kind === "choice") {
      const s = String(v);
      if (!p.choices || !(s in p.choices)) return { ok: false, reason: `"${p.label}" must be one of the listed options.` };
      out[p.name] = s;
    } else {
      const s = String(v).replace(/\r\n/g, "\n").trim();
      if (p.maxLength !== undefined && s.length > p.maxLength)
        return { ok: false, reason: `"${p.label}" is ${s.length} characters; the limit is ${p.maxLength}.` };
      out[p.name] = s;
    }
  }
  const unknown = Object.keys(raw).filter((k) => !action.params.some((p) => p.name === k));
  if (unknown.length) return { ok: false, reason: `Unexpected field: ${unknown.join(", ")}.` };
  return { ok: true, params: out };
}

export function estimateTotal(action: ActionTemplate, params: Record<string, string | number>): number | undefined {
  const pr = action.pricing;
  if (!pr) return undefined;
  const unit = pr.prices[String(params[pr.choiceParam])];
  const qty = Number(params[pr.qtyParam]);
  if (unit === undefined || !Number.isFinite(qty)) return undefined;
  return Math.round(unit * qty * 100) / 100;
}

export function evaluateRequest({ elf, sleigh, actionId, params, now }: PolicyInput): PolicyResult {
  if (elf.removedAt) {
    return { allowed: false, code: "removed", reason: `Your access was removed on ${fmtDate(elf.removedAt)}.` };
  }
  if (sleigh.status === "paused") {
    return { allowed: false, code: "paused", reason: `${sleigh.name} is paused by the owner right now.` };
  }
  const action = sleigh.actions.find((a) => a.id === actionId);
  if (!action) return { allowed: false, code: "unknown_action", reason: `${sleigh.name} has no action "${actionId}".` };

  const grant = elf.grants.find((g) => g.sleighId === sleigh.id && g.actions.includes(actionId));
  if (!grant) {
    return { allowed: false, code: "no_grant", reason: `You don't have permission to "${action.label}" on ${sleigh.name}.` };
  }
  if (grant.until && new Date(grant.until).getTime() < now.getTime()) {
    return { allowed: false, code: "expired", reason: `Your access to ${sleigh.name} ended on ${fmtDate(grant.until)}.` };
  }

  const norm = normalizeParams(action, params);
  if (!norm.ok) return { allowed: false, code: "invalid_params", reason: norm.reason };

  const estimatedTotal = estimateTotal(action, norm.params);
  const currency = action.pricing?.currency;
  let requiresApproval = false;
  let approvalReason: string | undefined;
  const rule = action.approval;
  if (rule.kind === "owner") {
    requiresApproval = true;
    approvalReason = rule.reason ?? "This action always needs the owner's approval.";
  } else if (rule.kind === "ownerAbove") {
    if (estimatedTotal === undefined || estimatedTotal > rule.amount) {
      requiresApproval = true;
      approvalReason =
        estimatedTotal === undefined
          ? "The total could not be estimated."
          : `${money(estimatedTotal, rule.currency)} is over the ${money(rule.amount, rule.currency)} limit.`;
    }
  }
  return { allowed: true, action, params: norm.params, requiresApproval, approvalReason, estimatedTotal, currency };
}

/** Which sleigh actions an elf can use right now (for the portal and the overview). */
export function activeGrants(elf: Elf, sleighs: Sleigh[], now: Date) {
  if (elf.removedAt) return [];
  return elf.grants
    .filter((g) => !g.until || new Date(g.until).getTime() >= now.getTime())
    .map((g) => ({ grant: g, sleigh: sleighs.find((s) => s.id === g.sleighId) }))
    .filter((x): x is { grant: (typeof elf.grants)[number]; sleigh: Sleigh } => Boolean(x.sleigh));
}
