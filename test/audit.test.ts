import { describe, expect, it } from "vitest";
import { appendAudit, verifyAudit } from "../src/audit.js";
import type { AuditEntry } from "../src/types.js";

function sample(): AuditEntry[] {
  const log: AuditEntry[] = [];
  appendAudit(log, { actor: "Dasher", action: "run.requested", detail: "Post an update on Snowpost", runId: "R-1" });
  appendAudit(log, { actor: "Santa (Grok Bot)", action: "run.done", detail: "Published", runId: "R-1" });
  appendAudit(log, { actor: "Mrs. Claus", action: "elf.removed", detail: "Cupid removed" });
  return log;
}

describe("The List (hash-chained audit log)", () => {
  it("verifies an untouched log", () => {
    const v = verifyAudit(sample());
    expect(v).toMatchObject({ ok: true, checked: 3 });
  });

  it("catches an edited entry", () => {
    const log = sample();
    log[1]!.detail = "Published something else";
    expect(verifyAudit(log)).toMatchObject({ ok: false, brokenAt: 2 });
  });

  it("catches a deleted entry", () => {
    const log = sample();
    log.splice(1, 1);
    expect(verifyAudit(log)).toMatchObject({ ok: false, brokenAt: 3 });
  });

  it("catches a forged entry even if its own hash is recomputed", () => {
    const log = sample();
    const forged = [...log.slice(0, 1)];
    appendAudit(forged, { actor: "Cupid", action: "grant.changed", detail: "made admin" });
    forged.push(log[2]!); // try to splice the real tail back on
    expect(verifyAudit(forged).ok).toBe(false);
  });
});
