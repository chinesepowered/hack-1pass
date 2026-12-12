// "The List, checked twice": a hash-chained audit log.
// Every entry commits to the previous entry's hash, so editing or deleting any past line breaks
// the chain from that point on. verifyAudit() re-derives every hash (check one) and every link
// (check two).

import type { AuditEntry } from "./types.js";
import { nowIso, sha256 } from "./util.js";

export const GENESIS_HASH = "0".repeat(64);

export interface AuditInput {
  actor: string;
  action: string;
  detail: string;
  runId?: string;
}

function canonical(e: Omit<AuditEntry, "hash">): string {
  return JSON.stringify([e.seq, e.at, e.actor, e.action, e.runId ?? null, e.detail, e.prevHash]);
}

export function appendAudit(log: AuditEntry[], input: AuditInput, at: string = nowIso()): AuditEntry {
  const prev = log[log.length - 1];
  const body: Omit<AuditEntry, "hash"> = {
    seq: (prev?.seq ?? 0) + 1,
    at,
    actor: input.actor,
    action: input.action,
    runId: input.runId,
    detail: input.detail,
    prevHash: prev?.hash ?? GENESIS_HASH,
  };
  const entry: AuditEntry = { ...body, hash: sha256(canonical(body)) };
  log.push(entry);
  return entry;
}

export interface AuditVerification {
  ok: boolean;
  checked: number;
  brokenAt?: number;
  headHash: string;
}

export function verifyAudit(log: AuditEntry[]): AuditVerification {
  let prevHash = GENESIS_HASH;
  for (const e of log) {
    const { hash, ...body } = e;
    const linkOk = e.prevHash === prevHash; // check one: the chain is unbroken
    const hashOk = sha256(canonical(body)) === hash; // check two: the entry is unchanged
    if (!linkOk || !hashOk) {
      return { ok: false, checked: log.length, brokenAt: e.seq, headHash: log[log.length - 1]?.hash ?? GENESIS_HASH };
    }
    prevHash = hash;
  }
  return { ok: true, checked: log.length, headHash: prevHash };
}
