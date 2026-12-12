// Streamable HTTP endpoint for Grok Bot's custom MCP connector, guarded by a bearer token.
// Sessions are stateful so the server can send approval cards (elicitation) mid-tool-call.

import { randomUUID } from "node:crypto";
import express, { type NextFunction, type Request, type Response, type Router } from "express";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { isInitializeRequest } from "@modelcontextprotocol/sdk/types.js";
import { buildMcpServer } from "../mcp.js";
import type { SecretSanta } from "../service.js";
import { safeEqual } from "../util.js";

export function mcpRouter(santa: SecretSanta, token: string): Router {
  const router = express.Router();
  const sessions = new Map<string, StreamableHTTPServerTransport>();

  const auth = (req: Request, res: Response, next: NextFunction) => {
    const m = /^Bearer\s+(.+)$/i.exec(req.header("authorization") ?? "");
    if (!m || !safeEqual(m[1]!.trim(), token)) {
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
    if (!transport) {
      if (sid) {
        res.status(404).json({ jsonrpc: "2.0", error: { code: -32000, message: "Session not found" }, id: null });
        return;
      }
      if (!isInitializeRequest(req.body)) {
        res.status(400).json({ jsonrpc: "2.0", error: { code: -32000, message: "Bad request: initialize first" }, id: null });
        return;
      }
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
