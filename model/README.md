# Faliz AI 0.5B

Faliz AI 0.5B is a downloadable local text-to-text model created by **Fahad Mohamed**. It runs with Ollama and llama.cpp and provides concise English, Swahili, and Arabic responses.

## Download

Download the latest Faliz AI package from:

https://github.com/gamesiteonline/faliz-ai-public/releases/latest

## Use with Ollama

Extract the package and run:

```bash
ollama create faliz -f Modelfile
ollama run faliz
```

## Use with llama.cpp

```bash
llama-cli -m faliz-qwen2.5-0.5b-q4_k_m.gguf -cnv -n 512
```

## Local API

```bash
curl http://localhost:11434/api/chat \
  -d '{"model":"faliz","messages":[{"role":"user","content":"Hello Faliz"}]}'
```

## Checksum

GGUF SHA-256:

`74a4da8c9fdbcd15bd1f6d01d621410d31c6fc00986f5eb687824e7b93d7a9db`

## Creator

Faliz AI was created by Fahad Mohamed.
