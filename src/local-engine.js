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
