# Faliz AI

Faliz AI is a lightweight local text-to-text assistant created by **Fahad Mohamed**. It supports Ollama and llama.cpp and is designed for offline conversations, WhatsApp bots, and local network use.

**Website:** [faliz-aukytq2k.manus.space](https://faliz-aukytq2k.manus.space)

## Download the model

Download the latest model package from the repository Releases page or use the direct package below:

[Download Faliz AI 0.5B](https://github.com/gamesiteonline/faliz-ai-public/releases/latest)

The package contains the GGUF weights, Ollama model file, checksum, and usage instructions.

## Use with Ollama

Extract the downloaded package, open a terminal in its folder, and run:

```bash
ollama create faliz -f Modelfile
ollama run faliz
```

## Use with llama.cpp

```bash
llama-cli -m faliz-qwen2.5-0.5b-q4_k_m.gguf -cnv -n 512
```

## Local API

Ollama provides the local API at `http://localhost:11434`. Example:

```bash
curl http://localhost:11434/api/chat \
  -d '{"model":"faliz","messages":[{"role":"user","content":"Hello Faliz"}]}'
```

## Faliz web service

The web service provides one endpoint:

```text
POST /api/generate
```

Send `prompt` and choose `mode` as `offline`, `cloud`, or `auto`. Offline mode uses the local Faliz model. The response identifies whether it came from local or cloud inference.

## Creator

Faliz AI was created by Fahad Mohamed.
