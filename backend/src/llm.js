import OpenAI from "openai";
import { config } from "./config.js";

let openaiClient = null;

function getOpenAI() {
  if (!config.openaiApiKey) return null;
  if (openaiClient) return openaiClient;
  openaiClient = new OpenAI({ apiKey: config.openaiApiKey });
  return openaiClient;
}

export async function generateAnswer({ system, user, history }) {
  if (config.llmProvider !== "openai") {
    return { text: "", tokensUsed: 0, provider: "none" };
  }

  const client = getOpenAI();
  if (!client) return { text: "", tokensUsed: 0, provider: "none" };

  const messages = [
    { role: "system", content: system },
    ...history.map((m) => ({ role: m.role, content: m.content })),
    { role: "user", content: user }
  ];

  const resp = await client.chat.completions.create({
    model: config.openaiModel,
    messages,
    temperature: 0.2
  });

  const text = resp.choices?.[0]?.message?.content?.trim() ?? "";
  const tokensUsed = resp.usage?.total_tokens ?? 0;
  return { text, tokensUsed, provider: "openai" };
}

