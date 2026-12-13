// Streamable HTTP endpoint for Grok Bot's custom MCP connector, guarded by a bearer token.
// Sessions are stateful so the server can send approval cards (elicitation) mid-tool-call.
// Each connection, tool call and rejected attempt is logged in one line (never the token).

import { randomUUID } from "node:crypto";
import express, { type NextFunction, type Request, type Response, type Router } from "express";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { isInitializeRequest } from "@modelcontextprotocol/sdk/types.js";
import { buildMcpServer } from "../mcp.js";
import type { SecretSanta } from "../service.js";
import { safeEqual } from "../util.js";

const log = (msg: string) => console.log(`  MCP  ${new Date().toLocaleTimeString("en-US", { hour12: false })}  ${msg}`);

export function mcpRouter(santa: SecretSanta, token: string, opts: { quiet?: boolean } = {}): Router {
  const router = express.Router();
  const sessions = new Map<string, StreamableHTTPServerTransport>();
  const say = opts.quiet ? () => {} : log;

  const auth = (req: Request, res: Response, next: NextFunction) => {
    const header = req.header("authorization") ?? "";
    const m = /^Bearer\s+(.+)$/i.exec(header);
    if (!m || !safeEqual(m[1]!.trim(), token)) {
      say(
        `rejected ${req.method}: ${
          !header ? "no Authorization header" : !m ? "Authorization header doesn't start with 'Bearer '" : "wrong token"
        }`,
      );
      res
        .status(401)
        .set("WWW-Authenticate", 'Bearer realm="secret-santa"')
        .json({ jsonrpc: "2.0", error: { code: -32001, message: "Unauthorized" }, id: null });
      return;
    }
    next();
  };

  router.post("/mcp", auth, async (req, res) => {
    const sid = req.header("mcp-session-id");
    let transport = sid ? sessions.get(sid) : undefined;
    const body = req.body as { method?: string; params?: { name?: string; clientInfo?: { name?: string; version?: string } } };
    if (!transport) {
      if (sid) {
        say("unknown session (the server restarted); the client should reconnect");
        res.status(404).json({ jsonrpc: "2.0", error: { code: -32000, message: "Session not found" }, id: null });
        return;
      }
      if (!isInitializeRequest(req.body)) {
        res.status(400).json({ jsonrpc: "2.0", error: { code: -32000, message: "Bad request: initialize first" }, id: null });
        return;
      }
      const client = body.params?.clientInfo;
      say(`connected: ${client?.name ?? "unknown client"}${client?.version ? ` ${client.version}` : ""}`);
      const created: StreamableHTTPServerTransport = new StreamableHTTPServerTransport({
        sessionIdGenerator: () => randomUUID(),
        onsessioninitialized: (id) => {
          sessions.set(id, created);
        },
      });
      created.onclose = () => {
        if (created.sessionId) sessions.delete(created.sessionId);
      };
      await buildMcpServer(santa).connect(created);
      transport = created;
    } else if (body.method === "tools/list") {
      say("listed tools");
    } else if (body.method === "tools/call") {
      say(`tool call: ${body.params?.name ?? "?"}`);
    }
    await transport.handleRequest(req, res, req.body);
  });

  const existing = async (req: Request, res: Response) => {
    const sid = req.header("mcp-session-id");
    const transport = sid ? sessions.get(sid) : undefined;
    if (!transport) {
      res.status(404).send("Session not found");
      return;
    }
    await transport.handleRequest(req, res);
  };
  router.get("/mcp", auth, existing);
  router.delete("/mcp", auth, existing);
  return router;
}
