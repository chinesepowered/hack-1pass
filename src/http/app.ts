import { fileURLToPath } from "node:url";
import express, { type NextFunction, type Request, type Response } from "express";
import type { Config } from "../config.js";
import type { EventBus, BusEvent } from "../events.js";
import { HttpError, type SecretSanta } from "../service.js";
import type { Grant } from "../types.js";
import { hmac, safeEqual, sha256 } from "../util.js";
import { clearCookie, parseCookies, setCookie } from "./cookies.js";
import { mcpRouter } from "./mcp-route.js";

export const PUBLIC_DIR = fileURLToPath(new URL("../../public/", import.meta.url));

export interface AppDeps {
  santa: SecretSanta;
  bus: EventBus;
  config: Config;
  /** Extra routers mounted only in demo mode (demo sites, demo bot, scenario controls). */
  demoRouters?: express.Router[];
}

type Locals = { elfId?: string };

// Pages are never cached: /workshop and /elf serve a different page before and after sign-in, and a
// heuristically cached sign-in page would otherwise come back right after a successful sign-in.
const page = (name: string) => (_req: Request, res: Response) =>
  res.sendFile(name, { root: PUBLIC_DIR, cacheControl: false, lastModified: false, etag: false, headers: { "Cache-Control": "no-store" } });

export function buildApp({ santa, bus, config, demoRouters = [] }: AppDeps): express.Express {
  const app = express();
  const demo = config.mode === "demo";
  app.disable("x-powered-by");
  app.set("trust proxy", true);
  app.use((_req, res, next) => {
    res.set("X-Content-Type-Options", "nosniff");
    res.set("Referrer-Policy", "no-referrer");
    res.set("X-Frame-Options", "SAMEORIGIN");
    next();
  });
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: false, limit: "64kb" }));

  // ── Grok Bot's MCP connector ──
  app.use(mcpRouter(santa, config.mcpToken, { quiet: demo }));

  // ── sessions ──
  const ownerCookie = hmac(config.sessionSecret, `owner:${sha256(config.ownerKey)}`);
  const isOwner = (req: Request) => demo || safeEqual(parseCookies(req.headers.cookie).ss_owner ?? "", ownerCookie);
  const elfCookie = (elfId: string, passHash: string) => `${elfId}.${hmac(config.sessionSecret, `${elfId}:${passHash}`)}`;
  const elfFrom = (req: Request): string | undefined => {
    const raw = parseCookies(req.headers.cookie).ss_elf;
    if (!raw) return undefined;
    const elfId = raw.slice(0, raw.lastIndexOf("."));
    const elf = santa.state.elves.find((e) => e.id === elfId);
    if (!elf || elf.removedAt) return undefined; // removal ends every session at once
    return safeEqual(raw, elfCookie(elf.id, elf.passHash)) ? elf.id : undefined;
  };
  const signInElf = (res: Response, elfId: string) => {
    const elf = santa.getElf(elfId);
    setCookie(res, "ss_elf", elfCookie(elf.id, elf.passHash), { maxAgeSec: 60 * 60 * 24 * 30, secure: config.secureCookies });
  };

  const requireOwner = (req: Request, res: Response, next: NextFunction) => {
    if (isOwner(req)) return next();
    res.status(401).json({ error: "Owner sign-in required." });
  };
  const requireElf = (req: Request, res: Response<unknown, Locals>, next: NextFunction) => {
    const elfId = elfFrom(req);
    if (!elfId) {
      const raw = parseCookies(req.headers.cookie).ss_elf ?? "";
      const removed = santa.state.elves.find((e) => e.removedAt && raw.startsWith(`${e.id}.`));
      if (removed) {
        res.status(403).json({ error: `Your access was removed by ${santa.state.owner.name}.`, removed: true });
        return;
      }
      res.status(401).json({ error: "Your elf pass isn't valid. Ask the owner for a new invite link." });
      return;
    }
    res.locals.elfId = elfId;
    next();
  };

  // ── pages ──
  app.use("/assets", express.static(PUBLIC_DIR, { maxAge: demo ? 0 : "1h", index: false }));
  app.get("/", (_req, res) => res.redirect("/workshop"));
  app.get("/healthz", (_req, res) => res.json({ ok: true, mode: config.mode }));

  app.get("/workshop", (req, res) => (isOwner(req) ? page("workshop.html")(req, res) : page("owner-login.html")(req, res)));
  app.post("/workshop/login", (req, res) => {
    const key = String(req.body?.key ?? "");
    if (!safeEqual(sha256(key), sha256(config.ownerKey))) {
      res.redirect("/workshop?error=1");
      return;
    }
    setCookie(res, "ss_owner", ownerCookie, { maxAgeSec: 60 * 60 * 12, secure: config.secureCookies });
    res.redirect("/workshop");
  });
  app.get("/workshop/logout", (_req, res) => {
    clearCookie(res, "ss_owner");
    res.redirect("/workshop");
  });

  app.get("/elf/join", (req, res) => {
    const elf = santa.findElfByPass(String(req.query.pass ?? ""));
    if (!elf || elf.removedAt) {
      res.redirect("/elf?invalid=1");
      return;
    }
    signInElf(res, elf.id);
    res.redirect("/elf");
  });
  app.get("/elf", (req, res) => {
    if (demo && typeof req.query.as === "string") {
      const elf = santa.state.elves.find((e) => e.id === req.query.as || e.name.toLowerCase() === String(req.query.as).toLowerCase());
      if (elf) {
        signInElf(res, elf.id);
        res.redirect(`/elf${req.query.embed ? "?embed=1" : ""}`);
        return;
      }
    }
    const raw = parseCookies(req.headers.cookie).ss_elf;
    const known = raw && santa.state.elves.some((e) => raw.startsWith(`${e.id}.`));
    // A removed elf still gets the portal so they see "your access was removed" instead of a dead page.
    if (elfFrom(req) || known) return page("elf.html")(req, res);
    return page("elf-welcome.html")(req, res);
  });
  app.get("/elf/logout", (_req, res) => {
    clearCookie(res, "ss_elf");
    res.redirect("/elf");
  });
  if (demo) app.get("/stage", page("stage.html"));

  // ── owner API ──
  const api = express.Router();
  api.get("/workshop/state", requireOwner, (_req, res) => res.json(santa.overview()));
  api.post("/workshop/runs/:id/decide", requireOwner, async (req, res) => {
    res.json(await santa.decide(String(req.params.id), Boolean(req.body?.approve), "dashboard"));
  });
  api.post("/workshop/runs/:id/spare-key", requireOwner, async (req, res) => {
    res.json(await santa.spareKey(String(req.params.id), "dashboard"));
  });
  api.post("/workshop/elves", requireOwner, (req, res) => {
    const grants = (Array.isArray(req.body?.grants) ? req.body.grants : []) as Grant[];
    const { elf, pass } = santa.addElf({
      name: String(req.body?.name ?? ""),
      email: String(req.body?.email ?? ""),
      role: String(req.body?.role ?? ""),
      grants: grants.map((g) => ({ sleighId: String(g.sleighId), actions: (g.actions ?? []).map(String), until: g.until || undefined })),
    });
    res.json({ elf: santa.publicElf(elf), inviteUrl: `${config.publicUrl}/elf/join?pass=${encodeURIComponent(pass)}` });
  });
  api.post("/workshop/elves/:id/remove", requireOwner, (req, res) => {
    const r = santa.removeElf(String(req.params.id), req.body?.reason ? String(req.body.reason) : undefined);
    res.json({ elf: santa.publicElf(r.elf), rotationsAvoided: r.rotationsAvoided, cancelled: r.cancelled });
  });
  api.post("/workshop/elves/:id/reissue", requireOwner, (req, res) => {
    const pass = santa.reissuePass(String(req.params.id));
    res.json({ inviteUrl: `${config.publicUrl}/elf/join?pass=${encodeURIComponent(pass)}` });
  });
  api.post("/workshop/elves/:id/grant", requireOwner, (req, res) => {
    const elf = santa.setGrant(
      String(req.params.id),
      String(req.body?.sleighId ?? ""),
      (req.body?.actions ?? []).map(String),
      req.body?.until ? String(req.body.until) : undefined,
    );
    res.json({ elf: santa.publicElf(elf) });
  });
  api.post("/workshop/sleighs/:id/pause", requireOwner, (req, res) => {
    res.json(santa.pauseSleigh(String(req.params.id), Boolean(req.body?.paused)));
  });
  api.post("/workshop/sync", requireOwner, async (_req, res) => {
    const r = await santa.syncCatalog();
    res.json({ found: r.found.length, warnings: r.warnings, unmatched: r.unmatched.map((u) => u.title) });
  });

  // ── elf API ──
  api.get("/elf/me", (req, res) => {
    const raw = parseCookies(req.headers.cookie).ss_elf;
    const elfId = elfFrom(req);
    if (!elfId) {
      // Tell a removed elf why, instead of a generic 401.
      const removed = raw ? santa.state.elves.find((e) => raw.startsWith(`${e.id}.`) && e.removedAt) : undefined;
      if (removed) {
        res.status(403).json({ removed: true, name: removed.name, removedAt: removed.removedAt, owner: santa.state.owner });
        return;
      }
      res.status(401).json({ error: "No valid elf pass." });
      return;
    }
    res.json(santa.elfView(elfId));
  });
  api.post("/elf/runs", requireElf, async (req, res: Response<unknown, Locals>) => {
    const run = await santa.requestRun(res.locals.elfId!, {
      sleighId: String(req.body?.sleighId ?? ""),
      actionId: String(req.body?.actionId ?? ""),
      params: typeof req.body?.params === "object" && req.body.params ? req.body.params : {},
    });
    res.json(run);
  });
  api.post("/elf/parse", requireElf, async (req, res: Response<unknown, Locals>) => {
    if (!santa.grok) {
      res.status(404).json({ error: "Plain-words requests need a Grok API key." });
      return;
    }
    const message = String(req.body?.message ?? "").slice(0, 1000);
    const parsed = await santa.grok.parseRequest(message, santa.parseOptions(res.locals.elfId!));
    res.json({ parsed });
  });

  // ── live updates (Server-Sent Events) ──
  const stream = (req: Request, res: Response, filter: (ev: BusEvent) => boolean) => {
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    });
    res.write("retry: 2000\n\n");
    const unsub = bus.subscribe((ev) => {
      if (filter(ev)) res.write(`id: ${ev.id}\nevent: ${ev.type}\ndata: ${JSON.stringify(ev.data)}\n\n`);
    });
    const ping = setInterval(() => res.write(": ping\n\n"), 15_000);
    req.on("close", () => {
      unsub();
      clearInterval(ping);
    });
  };
  api.get("/workshop/events", requireOwner, (req, res) => stream(req, res, () => true));
  api.get("/elf/events", (req, res) => {
    const raw = parseCookies(req.headers.cookie).ss_elf ?? "";
    const elfId = elfFrom(req) ?? santa.state.elves.find((e) => raw.startsWith(`${e.id}.`))?.id;
    if (!elfId) {
      res.status(401).end();
      return;
    }
    stream(req, res, (ev) => {
      const d = ev.data as { id?: string; elf?: { id: string } } | undefined;
      if (ev.type === "run") return d?.elf?.id === elfId;
      if (ev.type === "elf") return d?.id === elfId;
      return ev.type === "sleigh";
    });
  });

  app.use("/api", api);
  for (const r of demoRouters) app.use(r);

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof HttpError) {
      res.status(err.status).json({ error: err.message });
      return;
    }
    const message = err instanceof Error ? err.message : String(err);
    console.error("[secret-santa] unexpected error:", message);
    res.status(500).json({ error: message });
  });
  return app;
}
