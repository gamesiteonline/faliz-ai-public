const composer = document.querySelector("#composer");
const promptInput = document.querySelector("#prompt");
const sendButton = document.querySelector("#send-button");
const messages = document.querySelector("#messages");
const emptyState = document.querySelector("#empty-state");
const copyEndpoint = document.querySelector("#copy-endpoint");
const healthLabel = document.querySelector("#health-label");
const modeSelect = document.querySelector("#mode-select");
const exportChat = document.querySelector("#export-chat");
const clearChat = document.querySelector("#clear-chat");
const suggestedPrompts = document.querySelectorAll(".suggested-prompt");

let conversation = JSON.parse(localStorage.getItem("faliz.conversation") || "[]");
modeSelect.value = localStorage.getItem("faliz.mode") || "auto";

function saveConversation() {
  localStorage.setItem("faliz.conversation", JSON.stringify(conversation.slice(-40)));
}

function addMessage(role, text, extraClass = "") {
  const item = document.createElement("article");
  item.className = `message ${role} ${extraClass}`.trim();

  const avatar = document.createElement("div");
  avatar.className = "message-avatar";
  avatar.textContent = role === "user" ? "YOU" : "F";

  const body = document.createElement("div");
  body.className = "message-body";

  const label = document.createElement("p");
  label.className = "message-role";
  label.textContent = role === "user" ? "You" : "Faliz";

  const content = document.createElement("div");
  content.className = "message-text";
  content.textContent = text;

  body.append(label, content);
  item.append(avatar, body);
  messages.append(item);
  messages.parentElement.scrollTop = messages.parentElement.scrollHeight;
  return item;
}

function addTyping() {
  const item = document.createElement("article");
  item.className = "message assistant";
  item.innerHTML = '<div class="message-avatar">F</div><div class="message-body"><p class="message-role">Faliz</p><div class="typing">Thinking</div></div>';
  messages.append(item);
  messages.parentElement.scrollTop = messages.parentElement.scrollHeight;
  return item;
}

function resizeInput() {
  promptInput.style.height = "auto";
  promptInput.style.height = `${Math.min(promptInput.scrollHeight, 140)}px`;
}

conversation.forEach((item) => addMessage(item.role, item.content));
if (conversation.length) emptyState.classList.add("hidden");

async function sendPrompt(event) {
  event?.preventDefault();
  const prompt = promptInput.value.trim();
  if (!prompt || sendButton.disabled) return;

  emptyState.classList.add("hidden");
  addMessage("user", prompt);
  conversation.push({ role: "user", content: prompt });
  saveConversation();
  promptInput.value = "";
  resizeInput();
  sendButton.disabled = true;
  sendButton.querySelector("span:first-child").textContent = "Sending";
  const typing = addTyping();

  try {
    const response = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt, mode: modeSelect.value, messages: conversation.slice(0, -1).slice(-10), max_tokens: 300 }),
    });
    const payload = await response.json().catch(() => ({}));
    typing.remove();

    if (!response.ok || !payload.ok) {
      addMessage("assistant", payload.error || "Faliz could not complete that request. Please retry.", "error");
      return;
    }

    const sourceLabel = payload.fallback
      ? "Faliz · local fallback"
      : payload.source === "local" ? "Faliz · local" : payload.source === "cloud" ? "Faliz · cloud" : "Faliz";
    const responseMessage = addMessage("assistant", payload.text);
    responseMessage.querySelector(".message-role").textContent = sourceLabel;
    conversation.push({ role: "assistant", content: payload.text });
    saveConversation();
  } catch (_error) {
    typing.remove();
    addMessage("assistant", "The connection was interrupted. Your message is still available above—please retry.", "error");
  } finally {
    sendButton.disabled = false;
    sendButton.querySelector("span:first-child").textContent = "Send";
    promptInput.focus();
  }
}

promptInput.addEventListener("input", resizeInput);
promptInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    composer.requestSubmit();
  }
});
composer.addEventListener("submit", sendPrompt);
modeSelect.addEventListener("change", () => localStorage.setItem("faliz.mode", modeSelect.value));

suggestedPrompts.forEach((button) => {
  button.addEventListener("click", () => {
    promptInput.value = button.dataset.prompt || "";
    resizeInput();
    promptInput.focus();
  });
});

clearChat.addEventListener("click", () => {
  conversation = [];
  localStorage.removeItem("faliz.conversation");
  messages.replaceChildren();
  emptyState.classList.remove("hidden");
  promptInput.focus();
});

exportChat.addEventListener("click", () => {
  const payload = {
    exported_at: new Date().toISOString(),
    mode: modeSelect.value,
    messages: conversation,
  };
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));
  link.download = `faliz-conversation-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(link.href);
});

copyEndpoint.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(`${window.location.origin}/api/generate`);
    copyEndpoint.textContent = "Copied";
    setTimeout(() => { copyEndpoint.textContent = "Copy"; }, 1400);
  } catch (_error) {
    copyEndpoint.textContent = "Select URL";
  }
});

fetch("/health")
  .then((response) => {
    if (!response.ok) throw new Error("health");
    healthLabel.textContent = "Runtime ready";
  })
  .catch(() => {
    healthLabel.textContent = "Runtime offline";
  });
