import { describe, expect, it } from "vitest";
import { evaluateRequest } from "../src/policy.js";
import { defaultSleighs } from "../src/sleighs.js";
import type { Elf } from "../src/types.js";

const sleighs = defaultSleighs("http://test");
const snowpost = sleighs.find((s) => s.id === "snowpost")!;
const elfmart = sleighs.find((s) => s.id === "elfmart")!;
const now = new Date("2026-12-12T12:00:00Z");

const elf = (over: Partial<Elf> = {}): Elf => ({
  id: "elf_t",
  name: "Tinsel",
  email: "tinsel@example.com",
  role: "Volunteer",
  color: "#fff",
  passHash: "x",
  createdAt: now.toISOString(),
  grants: [
    { sleighId: "snowpost", actions: ["post_update"] },
    { sleighId: "elfmart", actions: ["place_order"] },
  ],
  ...over,
});

describe("policy", () => {
  it("auto-approves an allowed post", () => {
    const r = evaluateRequest({ elf: elf(), sleigh: snowpost, actionId: "post_update", params: { text: "  Hello!  " }, now });
    expect(r.allowed).toBe(true);
    if (r.allowed) {
      expect(r.requiresApproval).toBe(false);
      expect(r.params.text).toBe("Hello!");
    }
  });

  it("asks the owner when an order is over the limit, and not when it's under", () => {
    const over = evaluateRequest({ elf: elf(), sleigh: elfmart, actionId: "place_order", params: { product: "flour", quantity: 40 }, now });
    expect(over.allowed && over.requiresApproval).toBe(true);
    if (over.allowed) {
      expect(over.estimatedTotal).toBe(340);
      expect(over.approvalReason).toContain("$200.00");
    }
    const under = evaluateRequest({ elf: elf(), sleigh: elfmart, actionId: "place_order", params: { product: "flour", quantity: 10 }, now });
    expect(under.allowed && !under.requiresApproval).toBe(true);
  });

  it("refuses removed elves, paused sleighs, missing and expired grants", () => {
    expect(evaluateRequest({ elf: elf({ removedAt: now.toISOString() }), sleigh: snowpost, actionId: "post_update", params: { text: "x" }, now })).toMatchObject({ allowed: false, code: "removed" });
    expect(evaluateRequest({ elf: elf(), sleigh: { ...snowpost, status: "paused" }, actionId: "post_update", params: { text: "x" }, now })).toMatchObject({ allowed: false, code: "paused" });
    expect(evaluateRequest({ elf: elf(), sleigh: elfmart, actionId: "download_invoice", params: {}, now })).toMatchObject({ allowed: false, code: "no_grant" });
    const expired = elf({ grants: [{ sleighId: "snowpost", actions: ["post_update"], until: "2026-12-01T00:00:00Z" }] });
    expect(evaluateRequest({ elf: expired, sleigh: snowpost, actionId: "post_update", params: { text: "x" }, now })).toMatchObject({ allowed: false, code: "expired" });
  });

  it("validates parameters strictly", () => {
    const long = evaluateRequest({ elf: elf(), sleigh: snowpost, actionId: "post_update", params: { text: "a".repeat(281) }, now });
    expect(long).toMatchObject({ allowed: false, code: "invalid_params" });
    const badChoice = evaluateRequest({ elf: elf(), sleigh: elfmart, actionId: "place_order", params: { product: "reindeer", quantity: 1 }, now });
    expect(badChoice).toMatchObject({ allowed: false, code: "invalid_params" });
    const tooMany = evaluateRequest({ elf: elf(), sleigh: elfmart, actionId: "place_order", params: { product: "flour", quantity: 1000 }, now });
    expect(tooMany).toMatchObject({ allowed: false, code: "invalid_params" });
    const extra = evaluateRequest({ elf: elf(), sleigh: snowpost, actionId: "post_update", params: { text: "hi", password: "x" }, now });
    expect(extra).toMatchObject({ allowed: false, code: "invalid_params" });
  });
});
