// The demo bot stands in for the owner's Grok Bot when you run `pnpm demo` without a Grok Bot
// account. It is driven exactly the way Grok Bot is: a routine webhook wakes it, it talks to the
// real MCP endpoint over HTTP with the bearer token (secretsanta_get_task, secretsanta_progress,
// secretsanta_report_result), and it signs in to the demo sites through a simulated 1Password fill.
// Swap in a real Grok Bot (see grok-bot/SETUP.md) and nothing on the Secret Santa side changes.

import express from "express";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import type { BotNotice } from "../dispatch.js";
import { ELFMART_PRODUCTS } from "../sleighs.js";
import type { BotTask } from "../types.js";
import { money, safeEqual, sleep } from "../util.js";
import type { DemoVault } from "./vault.js";

export interface DemoBotOptions {
  localUrl: string;
  mcpToken: string;
  webhookKey: string;
  vault: DemoVault;
  /** Multiplier for the pauses between steps (1 = watchable, 0 = instant for tests). */
  pace: number;
}

export class DemoBot {
  private client: Client | null = null;
  private connecting: Promise<Client> | null = null;
  readonly busy = new Set<string>();

  constructor(private readonly o: DemoBotOptions) {}

  router(): express.Router {
    const r = express.Router();
    r.post("/demo/bot/webhook", (req, res) => {
      const m = /^Bearer\s+(.+)$/i.exec(req.header("authorization") ?? "");
      if (!m || !safeEqual(m[1]!.trim(), this.o.webhookKey)) {
        res.status(401).json({ error: "bad routine key" });
        return;
      }
      res.json({ accepted: true });
      const notice = req.body as BotNotice;
      setImmediate(() => void this.handle(notice));
    });
    return r;
  }

  private pause(ms: number): Promise<void> {
    return this.o.pace > 0 ? sleep(ms * this.o.pace) : Promise.resolve();
  }

  private async mcp(): Promise<Client> {
    if (this.client) return this.client;
    if (!this.connecting) {
      this.connecting = (async () => {
        const client = new Client({ name: "secret-santa-demo-bot", version: "1.0.0" });
        const transport = new StreamableHTTPClientTransport(new URL(`${this.o.localUrl}/mcp`), {
          requestInit: { headers: { authorization: `Bearer ${this.o.mcpToken}` } },
        });
        await client.connect(transport);
        this.client = client;
        return client;
      })().finally(() => {
        this.connecting = null;
      });
    }
    return this.connecting;
  }

  private async call(name: string, args: Record<string, unknown>) {
    try {
      return await (await this.mcp()).callTool({ name, arguments: args });
    } catch (err) {
      this.client = null;
      throw err;
    }
  }

  async close(): Promise<void> {
    await this.client?.close().catch(() => undefined);
    this.client = null;
  }

  async handle(notice: BotNotice): Promise<void> {
    // In the demo the owner answers approvals on the dashboard, which sends task.ready afterwards.
    if (notice?.source !== "secret-santa" || notice.event !== "task.ready") return;
    if (this.busy.has(notice.run_id)) return;
    this.busy.add(notice.run_id);
    try {
      await this.pause(900);
      const res = await this.call("secretsanta_get_task", { run_id: notice.run_id });
      const task = res.structuredContent as unknown as BotTask | undefined;
      if (!task?.run_id) return; // nothing to do (already handled, cancelled, waiting...)
      try {
        await this.perform(task);
      } catch (err) {
        await this.call("secretsanta_report_result", {
          run_id: task.run_id,
          outcome: "failed",
          summary: `The demo bot hit an error: ${err instanceof Error ? err.message : String(err)}`,
        });
      }
    } finally {
      this.busy.delete(notice.run_id);
    }
  }

  private async perform(task: BotTask): Promise<void> {
    const progress = (step: string) => this.call("secretsanta_progress", { run_id: task.run_id, step });
    const report = (outcome: "done" | "failed" | "needs_human", summary: string, evidence_url?: string) =>
      this.call("secretsanta_report_result", { run_id: task.run_id, outcome, summary, ...(evidence_url ? { evidence_url } : {}) });

    const site = new URL(task.site_url);
    const origin = site.origin;
    const local = `${this.o.localUrl}${site.pathname}`; // same site, reached over loopback

    await progress(`Opening ${task.sleigh} in a fresh browser`);
    await this.pause(1000);
    const loginPage = await (await fetch(`${local}/login`)).text();
    if (loginPage.includes('data-captcha="on"')) {
      await this.pause(800);
      await report("needs_human", `${task.sleigh} showed a "verify you're human" check, so a person has to sign in this time.`);
      return;
    }

    await progress(`1Password is filling the "${task.sign_in.onepassword_item}" login. The password never reaches the Bot`);
    const creds = this.o.vault.fill(task.sign_in.onepassword_item);
    if (!creds) throw new Error(`No "${task.sign_in.onepassword_item}" login was shared with the Bot.`);
    await this.pause(1300);
    const login = await fetch(`${local}/login`, {
      method: "POST",
      redirect: "manual",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ username: creds.username, password: creds.password }),
    });
    const cookie = login.headers.get("set-cookie")?.split(";")[0];
    if (login.status !== 303 || !cookie) {
      await report("failed", `Signing in to ${task.sleigh} didn't work (HTTP ${login.status}).`);
      return;
    }
    await progress(`Signed in to ${task.sleigh}`);
    await this.pause(900);

    if (task.action === "Post an update") {
      const text = String(task.data.text ?? "");
      await progress("Typing the post exactly as written");
      await this.pause(1400);
      const res = await fetch(`${local}/compose`, {
        method: "POST",
        redirect: "manual",
        headers: { "content-type": "application/x-www-form-urlencoded", cookie },
        body: new URLSearchParams({ text }),
      });
      const loc = res.headers.get("location");
      if (res.status !== 303 || !loc) return void (await report("failed", `Publishing failed (HTTP ${res.status}).`));
      await this.pause(500);
      await report("done", `Published “${text.length > 64 ? `${text.slice(0, 61)}…` : text}” on @northpolebakery.`, `${origin}${loc}`);
      return;
    }

    if (task.action === "Place an order") {
      const product = String(task.data.product ?? "");
      const quantity = Number(task.data.quantity ?? 0);
      const p = ELFMART_PRODUCTS[product];
      if (!p) return void (await report("failed", `Elfmart has no product "${product}".`));
      const total = Math.round(p.price * quantity * 100) / 100;
      await progress(`Adding ${quantity} × ${p.name} to the order`);
      await this.pause(1200);
      if (task.data.estimated_total && money(total) !== task.data.estimated_total) {
        return void (await report("failed", `The site total ${money(total)} doesn't match the approved ${task.data.estimated_total}, so nothing was ordered.`));
      }
      await progress(`Total checks out at ${money(total)}. Placing the order`);
      await this.pause(1000);
      const res = await fetch(`${local}/order`, {
        method: "POST",
        redirect: "manual",
        headers: { "content-type": "application/x-www-form-urlencoded", cookie },
        body: new URLSearchParams({ product, quantity: String(quantity) }),
      });
      const loc = res.headers.get("location");
      if (res.status !== 303 || !loc) return void (await report("failed", `Placing the order failed (HTTP ${res.status}).`));
      const receipt = await (await fetch(`${this.o.localUrl}${loc}`)).text();
      const orderId = /data-order="([^"]+)"/.exec(receipt)?.[1] ?? "the order";
      await report("done", `Placed order ${orderId}: ${quantity} × ${p.name} for ${money(total)}.`, `${origin}${loc}`);
      return;
    }

    if (task.action === "Get the latest invoice") {
      await progress("Opening the latest invoice");
      await this.pause(1100);
      const page = await (await fetch(`${local}/invoices/latest`, { headers: { cookie } })).text();
      const inv = /data-invoice="([^"]+)"/.exec(page)?.[1];
      const total = Number(/data-total="([^"]+)"/.exec(page)?.[1]);
      const receiptPath = /data-receipt="([^"]+)"/.exec(page)?.[1];
      if (!inv) return void (await report("failed", "Couldn't find an invoice on the page."));
      await report("done", `Latest invoice is ${inv} for ${money(total)}.`, receiptPath ? `${origin}${receiptPath}` : undefined);
      return;
    }

    await report("failed", `The demo bot doesn't know how to "${task.action}".`);
  }
}
