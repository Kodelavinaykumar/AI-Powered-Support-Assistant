import fs from "node:fs";
import { z } from "zod";
import { config } from "./config.js";

const DocItemSchema = z.object({
  title: z.string().min(1),
  content: z.string().min(1)
});

const DocsSchema = z.array(DocItemSchema).min(1);

let cached = null;

export function loadDocs() {
  if (cached) return cached;

  const raw = fs.readFileSync(config.docsPath, "utf-8");
  const parsed = JSON.parse(raw);
  cached = DocsSchema.parse(parsed);
  return cached;
}

