# Faliz AI 0.5B

Faliz AI 0.5B is a trained, lightweight local text-to-text assistant created by **Fahad Mohamed**. It runs with Ollama and llama.cpp and provides concise English, Swahili, and Arabic responses.

## Download

Download the latest Faliz AI package from:

https://github.com/gamesiteonline/faliz-ai-public/releases/latest

The package includes a quality Q4_K_M model and a smaller, faster Q4_0 model.

## Use the quality model with Ollama

Extract the package and run:

```bash
ollama create faliz -f Modelfile
ollama run faliz
```

## Use the faster model with Ollama

```bash
ollama create faliz-fast -f Modelfile.fast
ollama run faliz-fast
```

## Use with llama.cpp

Quality model:

```bash
llama-cli -m faliz-0.5b-q4_k_m.gguf -cnv -n 256
```

Fast model:

```bash
llama-cli -m faliz-0.5b-fast-q4_0.gguf -cnv -n 256
```

## Local API

```bash
curl http://localhost:11434/api/chat \
  -d '{"model":"faliz","messages":[{"role":"user","content":"Hello Faliz"}]}'
```

## Checksums

Quality Q4_K_M SHA-256:

`bf0b4cc8a188aeda3ae9188c3b9a9af11dc27823cd2ae5af88f60bfa9d432a3c`

Fast Q4_0 SHA-256:

`a853853ca44bfa088ab9255cde99afb710a9930389d4e415ae45e5e49bdf631c`

## Creator

Faliz AI was created by Fahad Mohamed.
