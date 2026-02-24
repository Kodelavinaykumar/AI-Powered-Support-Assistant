import "dotenv/config";

import cors from "cors";
import express from "express";
import rateLimit from "express-rate-limit";
import morgan from "morgan";
import { z } from "zod";

import { config } from "./config.js";
import { NO_INFO_REPLY } from "./constants.js";
import { loadDocs } from "./docs.js";
import {
  getConversation,
  getRecentMessages,
  initDb,
  insertMessage,
  listSessions,
  openDb,
  upsertSession
} from "./db.js";
import { generateAnswer } from "./llm.js";
import { buildSystemPrompt } from "./prompt.js";
import { findRelevantDocs } from "./retrieval.js";

function jsonError(res, status, code, message, details) {
  return res.status(status).json({
    error: {
      code,
      message,
      ...(details ? { details } : {})
    }
  });
}

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

const db = openDb();
initDb(db);
const docs = loadDocs();

const app = express();

app.use(morgan("dev"));
app.use(express.json({ limit: "1mb" }));
app.use(
  cors({
    origin: config.corsOrigin,
    credentials: false
  })
);

app.use(
  "/api",
  rateLimit({
    windowMs: config.rateLimitWindowMs,
    limit: config.rateLimitMax,
    standardHeaders: true,
    legacyHeaders: false
  })
);

app.get("/api/health", (_req, res) => res.json({ ok: true }));

app.post(
  "/api/chat",
  asyncHandler(async (req, res) => {
    const BodySchema = z.object({
      sessionId: z.string().min(1),
      message: z.string().min(1)
    });

    const parsed = BodySchema.safeParse(req.body);
    if (!parsed.success) {
      return jsonError(res, 400, "BAD_REQUEST", "Invalid request body", parsed.error.flatten());
    }

    const { sessionId, message } = parsed.data;

    upsertSession(db, sessionId);

    // Store user message first (so context is always loaded from SQLite).
    insertMessage(db, { sessionId, role: "user", content: message });

    // We want last 5 user+assistant pairs (= 10 messages) as context (excluding current user question).
    const recent = getRecentMessages(db, sessionId, 11);
    const contextHistory = recent.slice(0, Math.max(0, recent.length - 1)).slice(-10);

    const relevantDocs = findRelevantDocs(docs, message, { maxDocs: 3, minScore: 0.05 });

    let reply = NO_INFO_REPLY;
    let tokensUsed = 0;

    if (relevantDocs.length > 0) {
      const system = buildSystemPrompt({ relevantDocs });
      try {
        const llm = await generateAnswer({ system, user: message, history: contextHistory });
        tokensUsed = llm.tokensUsed ?? 0;
        reply = llm.text || relevantDocs[0].content;
      } catch (e) {
        reply = relevantDocs[0].content;
      }
    }

    insertMessage(db, { sessionId, role: "assistant", content: reply });

    return res.json({ reply, tokensUsed });
  })
);

app.get(
  "/api/conversations/:sessionId",
  asyncHandler(async (req, res) => {
    const ParamsSchema = z.object({ sessionId: z.string().min(1) });
    const parsed = ParamsSchema.safeParse(req.params);
    if (!parsed.success) {
      return jsonError(res, 400, "BAD_REQUEST", "Invalid sessionId");
    }

    const { sessionId } = parsed.data;
    const messages = getConversation(db, sessionId);
    return res.json({ sessionId, messages });
  })
);

app.get(
  "/api/sessions",
  asyncHandler(async (_req, res) => {
    const sessions = listSessions(db);
    return res.json({ sessions });
  })
);

app.use((req, res) => jsonError(res, 404, "NOT_FOUND", `Route not found: ${req.method} ${req.path}`));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, _next) => {
  if (err?.name === "ZodError") {
    return jsonError(res, 400, "BAD_REQUEST", "Validation error", err.flatten());
  }
  console.error(err);
  return jsonError(res, 500, "INTERNAL_SERVER_ERROR", "Something went wrong");
});

app.listen(config.port, () => {
  console.log(`Backend listening on http://localhost:${config.port}`);
  console.log(`Loaded docs: ${docs.length} items from ${config.docsPath}`);
});

