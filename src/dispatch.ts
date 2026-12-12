// Sends work to the owner's Grok Bot through a Grok Bot routine with a webhook trigger.
// The payload is deliberately thin: it carries a run ID and a pointer to the MCP tool. The Bot
// then pulls the authoritative task from Secret Santa with secretsanta_get_task, so a leaked
// webhook key can't be used to inject made-up work: unknown run IDs simply don't exist.

import { sleep } from "./util.js";

export type BotEvent = "task.ready" | "approval.requested";

export interface BotNotice {
  source: "secret-santa";
  event: BotEvent;
  run_id: string;
  needs_owner_approval: boolean;
  summary: string;
  next_step: string;
}

export interface DispatchTarget {
  url: string;
  key: string;
  label: string;
}

export interface DispatchResult {
  ok: boolean;
  status?: number;
  error?: string;
}

export class Dispatcher {
  constructor(private readonly target: DispatchTarget | null) {}

  get configured(): boolean {
    return this.target !== null;
  }

  get label(): string {
    return this.target?.label ?? "not configured";
  }

  async notify(notice: BotNotice): Promise<DispatchResult> {
    if (!this.target) return { ok: false, error: "No Grok Bot routine webhook is configured yet." };
    let lastError = "";
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const res = await fetch(this.target.url, {
          method: "POST",
          headers: { "content-type": "application/json", authorization: `Bearer ${this.target.key}` },
          body: JSON.stringify(notice),
          signal: AbortSignal.timeout(10_000),
        });
        if (res.ok) return { ok: true, status: res.status };
        lastError = `HTTP ${res.status}`;
        if (res.status < 500) return { ok: false, status: res.status, error: lastError };
      } catch (err) {
        lastError = err instanceof Error ? err.message : String(err);
      }
      await sleep(400);
    }
    return { ok: false, error: lastError };
  }
}
