import { env } from '../config/env.js';

/**
 * Provider-agnostic LLM client (OpenAI-compatible chat completions API).
 * Works with OpenAI, OpenRouter, Groq, Together, local Ollama (openai plugin), etc.
 * Returns null on any failure so callers can fall back to the deterministic Brain.
 */
export interface LlmMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LlmResult {
  content: string;
  promptTokens: number;
  completionTokens: number;
}

export function isLlmEnabled(): boolean {
  return env.AI_API_KEY.length > 0;
}

export async function chatComplete(messages: LlmMessage[]): Promise<LlmResult | null> {
  if (!isLlmEnabled()) return null;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30_000);
  try {
    const res = await fetch(`${env.AI_BASE_URL.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.AI_API_KEY}`,
      },
      body: JSON.stringify({
        model: env.AI_MODEL,
        messages,
        max_tokens: env.AI_MAX_TOKENS,
        temperature: 0.4,
      }),
    });
    if (!res.ok) {
      console.error(`AI provider error ${res.status}`);
      return null;
    }
    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
      usage?: { prompt_tokens?: number; completion_tokens?: number };
    };
    const content = data.choices?.[0]?.message?.content?.trim();
    if (!content) return null;
    return {
      content,
      promptTokens: data.usage?.prompt_tokens ?? 0,
      completionTokens: data.usage?.completion_tokens ?? 0,
    };
  } catch (err) {
    console.error('AI provider request failed:', err instanceof Error ? err.message : err);
    return null;
  } finally {
    clearTimeout(timeout);
  }
}
