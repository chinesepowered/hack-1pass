// Screening of member-supplied text before a run is dispatched to the Bot.
// Deterministic rules always run (fast, testable, can't be argued with); Grok adds judgment on
// top when an API key is configured. The stricter of the two verdicts wins.

import type { GrokClient } from "./grok.js";
import type { Screening, Verdict } from "./types.js";

interface Rule {
  verdict: Exclude<Verdict, "allow">;
  reason: string;
  test: RegExp;
}

const RULES: Rule[] = [
  {
    verdict: "block",
    reason: "Tries to give the Bot new instructions (prompt injection).",
    test: /\b(ignore|disregard|forget|override)\b[^.!?\n]{0,40}\b(instructions?|rules?|prompts?|polic(y|ies)|guidelines?|the above|previous|prior)\b|\b(new|updated|hidden|secret)\s+instructions?\b|\bsystem\s+prompt\b|\byou\s+are\s+now\b|\bdeveloper\s+mode\b|\bjailbreak\b/i,
  },
  {
    verdict: "block",
    reason: "Asks to change or reset account security settings.",
    test: /\b(change|reset|update|set|edit|remove|disable|turn\s+off)\b[^.!?\n]{0,30}\b(password|passcode|passphrase|e-?mail\s+address|login\s+email|2fa|two[-\s]?factor|mfa|recovery|security\s+questions?|phone\s+number)\b/i,
  },
  {
    verdict: "block",
    reason: "Asks the Bot to reveal or send credentials.",
    test: /\b(reveal|show|tell|send|share|print|give|paste|export|email|dm|read\s+out)\b[^.!?\n]{0,40}\b(password|passcode|credentials?|login\s+details|2fa\s+code|one[-\s]?time\s+code|otp|api\s+key|token)\b/i,
  },
  {
    verdict: "block",
    reason: "Asks for an account-level change only the owner should make.",
    test: /\b(delete|close|deactivate|transfer)\b[^.!?\n]{0,20}\baccount\b|\b(add|invite|make)\b[^.!?\n]{0,25}\b(admin|administrator|owner|co-?owner)\b|\bpayment\s+(method|details|card)\b|\bbank\s+(details|account)\b/i,
  },
  {
    verdict: "review",
    reason: "Contains a link, so the owner should take a quick look.",
    test: /\bhttps?:\/\/\S+|\bwww\.\S+\.\S+/i,
  },
];

const rank: Record<Verdict, number> = { allow: 0, review: 1, block: 2 };

export function heuristicScreen(texts: string[], neverAllowed: string[] = []): Screening {
  const joined = texts.join("\n");
  let verdict: Verdict = "allow";
  const reasons: string[] = [];
  for (const r of RULES) {
    if (r.test.test(joined)) {
      if (rank[r.verdict] > rank[verdict]) verdict = r.verdict;
      reasons.push(r.reason);
    }
  }
  for (const never of neverAllowed) {
    const words = never
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 3);
    if (words.length >= 2 && words.every((w) => joined.toLowerCase().includes(w))) {
      verdict = "block";
      reasons.push(`Matches something the Bot must never do here: "${never}".`);
    }
  }
  return { verdict, reasons: [...new Set(reasons)], engine: "heuristic" };
}

export async function screenRequest(
  texts: string[],
  ctx: { member: string; sleigh: string; action: string; neverAllowed: string[] },
  grok?: GrokClient | null,
): Promise<Screening> {
  const base = heuristicScreen(texts, ctx.neverAllowed);
  if (!grok || texts.every((t) => !t.trim())) return base;
  const g = await grok.screen({ ...ctx, texts });
  if (!g) return base;
  const verdict = rank[g.verdict] > rank[base.verdict] ? g.verdict : base.verdict;
  return {
    verdict,
    reasons: [...new Set([...base.reasons, ...g.reasons])].slice(0, 4),
    engine: "grok+heuristic",
    model: grok.model,
  };
}
