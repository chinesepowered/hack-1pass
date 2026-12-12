// Starting state: the North Pole Bakery, its owner (Mrs. Claus), her Grok Bot (Santa), three elves
// and a little history so the dashboard isn't empty when the demo starts.

import { appendAudit } from "../audit.js";
import { generate } from "../onepassword.js";
import type { Activity, Elf, OwnerProfile, Run, Sleigh, State } from "../types.js";
import { sha256 } from "../util.js";

export const DEMO_ELVES: Array<Omit<Elf, "passHash" | "createdAt">> = [
  {
    id: "elf_dasher",
    name: "Dasher",
    email: "dasher@northpole.example",
    role: "Social media volunteer",
    color: "#ff6b81",
    grants: [{ sleighId: "snowpost", actions: ["post_update"] }],
  },
  {
    id: "elf_comet",
    name: "Comet",
    email: "comet@northpole.example",
    role: "Kitchen lead",
    color: "#4fb3ff",
    grants: [{ sleighId: "elfmart", actions: ["place_order", "download_invoice"] }],
  },
  {
    id: "elf_cupid",
    name: "Cupid",
    email: "cupid@northpole.example",
    role: "Holiday volunteer",
    color: "#b48cff",
    grants: [{ sleighId: "snowpost", actions: ["post_update"], until: `${new Date().getUTCFullYear()}-12-31T23:59:59.000Z` }],
  },
];

export interface SeedResult {
  state: State;
  /** Posts that the history runs "published", so the demo Snowpost site matches the dashboard. */
  historyPosts: Array<{ text: string; at: string }>;
}

export function buildInitialState(opts: {
  owner: OwnerProfile;
  sleighs: Sleigh[];
  elves: boolean;
  history: boolean;
  publicUrl: string;
  /** Who signs runs in the seeded history: "Grok Bot" live, "demo bot" in the demo. */
  botLabel?: string;
  now?: Date;
}): SeedResult {
  const now = opts.now ?? new Date();
  const ago = (min: number) => new Date(now.getTime() - min * 60_000).toISOString();
  const state: State = {
    version: 1,
    owner: opts.owner,
    sleighs: opts.sleighs,
    elves: [],
    runs: [],
    audit: [],
    activity: [],
    counters: { run: 1000, activity: 0, rotationsAvoided: 0, spareKeys: 0 },
  };
  const act = (at: string, actor: string, icon: string, text: string, tone: Activity["tone"], runId?: string) =>
    state.activity.push({ id: ++state.counters.activity, at, actor, icon, text, tone, runId });

  appendAudit(state.audit, { actor: opts.owner.name, action: "workshop.opened", detail: `Secret Santa started for ${opts.owner.org}.` }, ago(300));
  act(ago(300), "Secret Santa", "🎄", `Workshop opened for ${opts.owner.org}`, "info");

  if (opts.elves) {
    for (const e of DEMO_ELVES) {
      state.elves.push({ ...e, passHash: sha256(generate.elfPass()), createdAt: ago(290) });
      appendAudit(state.audit, { actor: opts.owner.name, action: "elf.added", detail: `${e.name} <${e.email}>.` }, ago(290));
    }
  }

  const historyPosts: SeedResult["historyPosts"] = [];
  if (opts.elves && opts.history) {
    const bot = `${opts.owner.botName} (${opts.botLabel ?? "Grok Bot"})`;
    const done = (
      elfId: string,
      sleighId: string,
      actionId: string,
      params: Record<string, string | number>,
      startMin: number,
      seconds: number,
      summary: string,
      evidencePath?: string,
    ) => {
      const id = `R-${++state.counters.run}`;
      const createdAt = ago(startMin);
      const doneAt = new Date(new Date(createdAt).getTime() + seconds * 1000).toISOString();
      const claimedAt = new Date(new Date(createdAt).getTime() + 2000).toISOString();
      const elf = state.elves.find((e) => e.id === elfId)!;
      const sleigh = state.sleighs.find((s) => s.id === sleighId)!;
      const action = sleigh.actions.find((a) => a.id === actionId)!;
      const run: Run = {
        id,
        elfId,
        sleighId,
        actionId,
        params,
        status: "done",
        screening: { verdict: "allow", reasons: [], engine: "heuristic" },
        approval: { required: false, decidedBy: "policy", decidedAt: createdAt, via: "policy" },
        dispatches: [{ at: createdAt, event: "task.ready", ok: true, target: opts.botLabel === "demo bot" ? "demo bot (stands in for Grok Bot)" : "Grok Bot routine" }],
        claimedAt,
        progress: [],
        result: { outcome: "done", summary, evidenceUrl: evidencePath ? `${opts.publicUrl}${evidencePath}` : undefined, at: doneAt },
        createdAt,
        updatedAt: doneAt,
      };
      state.runs.push(run);
      appendAudit(state.audit, { actor: elf.name, action: "run.requested", detail: `${action.label} on ${sleigh.name}`, runId: id }, createdAt);
      appendAudit(state.audit, { actor: "Secret Santa", action: "approval.auto", detail: "Within policy; no approval needed.", runId: id }, createdAt);
      appendAudit(state.audit, { actor: bot, action: "run.claimed", detail: `Picked up by ${bot}.`, runId: id }, claimedAt);
      appendAudit(state.audit, { actor: bot, action: "run.done", detail: summary, runId: id }, doneAt);
      act(createdAt, elf.name, "📨", `${elf.name} asked: ${action.label} on ${sleigh.name}`, "info", id);
      act(doneAt, bot, "🎁", `Done for ${elf.name}: ${summary}`, "good", id);
    };

    done("elf_comet", "elfmart", "download_invoice", {}, 185, 38, "Latest invoice is INV-2470 for $330.00.");
    const stollen = "Stollen is back! Fresh loaves every morning until Christmas Eve. 🎄";
    historyPosts.push({ text: stollen, at: ago(120 - 0.7) });
    done("elf_dasher", "snowpost", "post_update", { text: stollen }, 120, 41, `Published “${stollen}” on @northpolebakery.`, "/demo/snowpost/p/3");
    const cocoa = "Hot cocoa is on the house for anyone in an ugly sweater this weekend ☕";
    historyPosts.push({ text: cocoa, at: ago(70 - 0.6) });
    done("elf_cupid", "snowpost", "post_update", { text: cocoa }, 70, 36, `Published “${cocoa.slice(0, 61)}…” on @northpolebakery.`, "/demo/snowpost/p/4");
  }
  return { state, historyPosts };
}
