import path from "node:path";

export const config = {
  port: Number(process.env.PORT ?? 3001),
  corsOrigin: process.env.CORS_ORIGIN ?? "http://localhost:5173",
  databasePath:
    process.env.SQLITE_PATH ??
    path.join(process.cwd(), "data", "support-assistant.sqlite"),
  docsPath:
    process.env.DOCS_PATH ??
    path.join(process.cwd(), "..", "docs.json"),
  llmProvider: (process.env.LLM_PROVIDER ?? "openai").toLowerCase(),
  openaiApiKey: process.env.OPENAI_API_KEY ?? "",
  openaiModel: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
  rateLimitWindowMs: Number(process.env.RATE_LIMIT_WINDOW_MS ?? 60_000),
  rateLimitMax: Number(process.env.RATE_LIMIT_MAX ?? 30)
};

