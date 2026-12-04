const LOCAL_TIMEOUT_MS = 60000;
const DEFAULT_OLLAMA_URL = "http://127.0.0.1:11434";
const DEFAULT_LLAMA_URL = "http://127.0.0.1:8080";

function withTimeout(ms) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return { controller, clear: () => clearTimeout(timer) };
}

function normalizeText(value) {
  return String(value ?? "").trim();
}

function localMessages({ systemPrompt, prompt, messages = [] }) {
  return [
    { role: "system", content: systemPrompt },
    ...messages.slice(-10),
    { role: "user", content: prompt },
  ];
}

async function requestJson(url, options = {}) {
  const timeout = withTimeout(LOCAL_TIMEOUT_MS);
  try {
    const response = await fetch(url, { ...options, signal: timeout.controller.signal });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(payload?.error || payload?.message || `Local engine returned ${response.status}`);
      error.status = response.status;
      throw error;
    }
    return payload;
  } finally {
    timeout.clear();
  }
}

async function generateWithOllama({ baseUrl, model, systemPrompt, prompt, messages, maxTokens }) {
  const payload = await requestJson(`${baseUrl.replace(/\/$/, "")}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      stream: false,
      messages: localMessages({ systemPrompt, prompt, messages }),
      options: {
        num_predict: Math.min(maxTokens, 256),
        num_ctx: 2048,
        num_batch: 512,
        temperature: 0.2,
        top_p: 0.9,
      },
      keep_alive: "10m",
    }),
  });

  const text = normalizeText(payload?.message?.content);
  if (!text) throw new Error("Ollama returned an empty response");
  return { text, model, source: "local", runtime: "ollama" };
}

async function generateWithLlamaCpp({ baseUrl, model, systemPrompt, prompt, messages, maxTokens }) {
  const payload = await requestJson(`${baseUrl.replace(/\/$/, "")}/v1/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      stream: false,
      messages: localMessages({ systemPrompt, prompt, messages }),
      max_tokens: maxTokens,
      temperature: 0.2,
    }),
  });

  const text = normalizeText(payload?.choices?.[0]?.message?.content);
  if (!text) throw new Error("llama.cpp returned an empty response");
  return { text, model: payload.model || model, source: "local", runtime: "llama.cpp" };
}

export async function generateLocalReply(input) {
  const ollamaUrl = process.env.OLLAMA_BASE_URL || DEFAULT_OLLAMA_URL;
  const ollamaModel = process.env.FALIZ_LOCAL_MODEL || "faliz";
  const llamaUrl = process.env.LLAMACPP_BASE_URL || DEFAULT_LLAMA_URL;
  const llamaModel = process.env.FALIZ_LLAMA_MODEL || "faliz";

  try {
    return await generateWithOllama({ ...input, baseUrl: ollamaUrl, model: ollamaModel });
  } catch (ollamaError) {
    try {
      return await generateWithLlamaCpp({ ...input, baseUrl: llamaUrl, model: llamaModel });
    } catch (llamaError) {
      const error = new Error("No local Faliz engine is available. Start Ollama or llama.cpp, then retry.");
      error.code = "LOCAL_ENGINE_UNAVAILABLE";
      error.details = { ollama: ollamaError.message, llamaCpp: llamaError.message };
      throw error;
    }
  }
}

function fallbackText(prompt) {
  const text = normalizeText(prompt);
  const lower = text.toLowerCase();

  if (/who (created|made) you|your creator|من صنعك|nani ulikufanya/i.test(text)) {
    return "I was created by Fahad Mohamed for Faliz AI.";
  }

  if (/^(hi|hello|hey|habari|jambo|مرحبا|السلام عليكم)\b/i.test(text)) {
    if (/habari|jambo/i.test(text)) return "Habari! Niko tayari kukusaidia.";
    if (/مرحبا|السلام عليكم/i.test(text)) return "مرحباً! أنا جاهز لمساعدتك.";
    return "Hello! I’m Faliz AI. How can I help?";
  }

  const arithmetic = text.match(/^\s*(-?\d+(?:\.\d+)?)\s*([+\-*\/]\s*-?\d+(?:\.\d+)?)\s*\??\s*$/);
  if (arithmetic) {
    try {
      const expression = `${arithmetic[1]}${arithmetic[2]}`;
      const result = Function(`"use strict"; return (${expression})`)();
      if (Number.isFinite(result)) return String(result);
    } catch {
      // Continue with the general fallback for malformed expressions.
    }
  }

  if (lower.includes("translate") || lower.includes("tafsiri")) {
    return "I can translate short text between English, Swahili, and Arabic. Send the text and target language.";
  }

  if (!text) return "I’m Faliz AI, created by Fahad Mohamed. Send me a message and I’ll help.";
  return `I’m Faliz AI, created by Fahad Mohamed. I received: “${text.slice(0, 240)}”. Connect a Faliz cloud provider or local Ollama runtime for full model generation.`;
}

export async function generateFallbackReply(input) {
  return {
    text: fallbackText(input.prompt),
    model: "faliz-serverless-fallback",
    source: "fallback",
    runtime: "serverless",
  };
}
