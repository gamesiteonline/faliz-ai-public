import express from "express";
import { validateGenerationInput } from "./src/faliz-engine.js";
import { routeFalizRequest } from "./src/model-router.js";

const app = express();
const port = Number(process.env.PORT) || 3000;

app.disable("x-powered-by");
app.use(express.json({ limit: "64kb" }));
app.use(express.static("public", { extensions: ["html"] }));

app.get("/health", (_req, res) => {
  res.status(200).json({ ok: true, service: "faliz", status: "ready" });
});

app.post("/api/generate", async (req, res) => {
  const input = validateGenerationInput(req.body);
  if (input.error) {
    return res.status(400).json({ ok: false, error: input.error });
  }

  try {
    const result = await routeFalizRequest({
      ...input.value,
      mode: req.body?.mode,
    });
    return res.status(200).json({ ok: true, ...result });
  } catch (error) {
    console.error("Faliz generation error:", error.message);

    if (error.code === "MODEL_NOT_CONFIGURED" || error.code === "LOCAL_ENGINE_UNAVAILABLE") {
      return res.status(503).json({
        ok: false,
        error: error.code === "LOCAL_ENGINE_UNAVAILABLE"
          ? "No local Faliz engine is available. Start Ollama or llama.cpp, then retry."
          : "Faliz cloud model service is not configured yet",
      });
    }

    if (error.name === "AbortError") {
      return res.status(504).json({
        ok: false,
        error: "Faliz took too long to respond. Please retry the same message.",
      });
    }

    const status = error.status === 429 || error.retryable ? 503 : 502;
    return res.status(status).json({
      ok: false,
      error: "Faliz could not complete that request. Please retry.",
    });
  }
});

app.use((error, _req, res, next) => {
  if (error?.type === "entity.too.large") {
    return res.status(413).json({ ok: false, error: "request body is too large" });
  }

  if (error instanceof SyntaxError && "body" in error) {
    return res.status(400).json({ ok: false, error: "request body must be valid JSON" });
  }

  return next(error);
});

app.use((req, res, next) => {
  if (req.method === "GET" && !req.path.startsWith("/api/") && req.path !== "/health") {
    return res.sendFile("index.html", { root: "public" });
  }
  return next();
});

app.listen(port, "0.0.0.0", () => {
  console.log(`Faliz listening on 0.0.0.0:${port}`);
});
