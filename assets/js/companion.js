document.addEventListener("DOMContentLoaded", () => {
  const chatForm = document.getElementById("chat-form");
  const chatInput = document.getElementById("chat-input");
  const chatMessages = document.getElementById("chat-messages");
  const sendButton = document.getElementById("send-button");
  const newChatButton = document.getElementById("new-chat");
  const characterCount = document.getElementById("character-count");
  const chatError = document.getElementById("chat-error");

  if (
    !chatForm ||
    !chatInput ||
    !chatMessages ||
    !sendButton ||
    !newChatButton ||
    !characterCount ||
    !chatError
  ) {
    console.error("MYWELL Companion: Required elements not found.");
    return;
  }

  const conversation = [];

  const MAX_MESSAGE_LENGTH = 2000;
  const MAX_HISTORY = 12;
  const REQUEST_TIMEOUT = 45000;

  let isLoading = false;

  // ==========================================
  // UTILITIES
  // ==========================================

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[char]);
  }

  function formatMessage(text) {
    let safe = escapeHTML(text);

    safe = safe.replace(/```([\s\S]*?)```/g, (_, code) => {
      return `<pre><code>${code.trim()}</code></pre>`;
    });

    safe = safe.replace(/`([^`]+)`/g, "<code>$1</code>");
    safe = safe.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
    safe = safe.replace(/\*(.*?)\*/g, "<em>$1</em>");

    safe = safe.replace(/^### (.+)$/gm, "<strong>$1</strong>");
    safe = safe.replace(/^## (.+)$/gm, "<strong>$1</strong>");

    safe = safe.replace(/^\s*[-*]\s+(.+)$/gm, "<li>$1</li>");
    safe = safe.replace(/(<li>.*<\/li>\n?)+/g, match => {
      return `<ul>${match}</ul>`;
    });

    return safe
      .split(/\n{2,}/)
      .map(paragraph => {
        const trimmed = paragraph.trim();

        if (!trimmed) return "";

        if (
          trimmed.startsWith("<ul>") ||
          trimmed.startsWith("<pre>")
        ) {
          return trimmed;
        }

        return `<p>${trimmed.replace(/\n/g, "<br>")}</p>`;
      })
      .join("");
  }

  function getTime() {
    return new Intl.DateTimeFormat("id-ID", {
      hour: "2-digit",
      minute: "2-digit"
    }).format(new Date());
  }

  function scrollToBottom() {
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function hideError() {
    chatError.hidden = true;
    chatError.textContent = "";
  }

  function showError(message) {
    chatError.textContent = message;
    chatError.hidden = false;
  }

  function refreshIcons() {
    if (window.lucide) {
      window.lucide.createIcons();
    }
  }

  // ==========================================
  // MESSAGE RENDERING
  // ==========================================

  function createMessage(role, content) {
    const wrapper = document.createElement("div");
    wrapper.className = `chat-message ${role}`;

    const avatar = document.createElement("div");
    avatar.className = "message-avatar";

    const avatarIcon = document.createElement("i");
    avatarIcon.setAttribute(
      "data-lucide",
      role === "user" ? "user-round" : "sparkles"
    );

    avatar.appendChild(avatarIcon);

    const messageContent = document.createElement("div");
    messageContent.className = "message-content";

    const bubble = document.createElement("div");
    bubble.className = "message-bubble";
    bubble.innerHTML = formatMessage(content);

    const time = document.createElement("span");
    time.className = "message-time";
    time.textContent = getTime();

    messageContent.append(bubble, time);
    wrapper.append(avatar, messageContent);

    chatMessages.appendChild(wrapper);

    refreshIcons();
    scrollToBottom();

    return wrapper;
  }

  function showTyping() {
    const wrapper = document.createElement("div");
    wrapper.className = "chat-message assistant";
    wrapper.id = "typing-indicator";

    const avatar = document.createElement("div");
    avatar.className = "message-avatar";

    const icon = document.createElement("i");
    icon.setAttribute("data-lucide", "sparkles");
    avatar.appendChild(icon);

    const content = document.createElement("div");
    content.className = "message-content";

    const typing = document.createElement("div");
    typing.className = "typing-indicator";

    for (let i = 0; i < 3; i++) {
      typing.appendChild(document.createElement("span"));
    }

    content.appendChild(typing);
    wrapper.append(avatar, content);

    chatMessages.appendChild(wrapper);

    refreshIcons();
    scrollToBottom();
  }

  function removeTyping() {
    document.getElementById("typing-indicator")?.remove();
  }

  // ==========================================
  // LOADING STATE
  // ==========================================

  function setLoading(loading) {
    isLoading = loading;

    sendButton.disabled = loading;
    chatInput.disabled = loading;
    newChatButton.disabled = loading;

    sendButton.innerHTML = loading
      ? '<i data-lucide="loader-circle"></i>'
      : '<i data-lucide="arrow-up"></i>';

    refreshIcons();
  }

  // ==========================================
  // CONVERSATION CONTEXT
  // ==========================================

  function getConversationContext() {
    const context = conversation.slice(-MAX_HISTORY);

    // API harus menerima percakapan yang dimulai
    // dengan pesan user, bukan assistant.
    while (
      context.length > 0 &&
      context[0].role !== "user"
    ) {
      context.shift();
    }

    return context;
  }

  // ==========================================
  // SEND MESSAGE
  // ==========================================

  async function sendMessage(message) {
    const trimmed = message.trim();

    if (!trimmed || isLoading) return;

    if (trimmed.length > MAX_MESSAGE_LENGTH) {
      showError(
        "Pesan terlalu panjang. Maksimal 2.000 karakter."
      );
      return;
    }

    hideError();

    document.getElementById("welcome-message")?.remove();

    const userBubble = createMessage("user", trimmed);

    conversation.push({
      role: "user",
      content: trimmed
    });

    chatInput.value = "";
    characterCount.textContent = "0 / 2000";
    chatInput.style.height = "auto";

    setLoading(true);
    showTyping();

    const controller = new AbortController();

    const timeout = setTimeout(() => {
      controller.abort();
    }, REQUEST_TIMEOUT);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        signal: controller.signal,
        body: JSON.stringify({
          messages: getConversationContext()
        })
      });

      let data;

      try {
        data = await response.json();
      } catch {
        throw new Error("Respons server tidak dapat dibaca.");
      }

      if (!response.ok) {
        throw new Error(
          data.error || "AI belum bisa merespons. Coba lagi."
        );
      }

      if (
        !data.reply ||
        typeof data.reply !== "string" ||
        !data.reply.trim()
      ) {
        throw new Error(
          "Respons AI tidak valid. Silakan coba lagi."
        );
      }

      conversation.push({
        role: "assistant",
        content: data.reply.trim()
      });

      removeTyping();

      createMessage("assistant", data.reply.trim());

    } catch (error) {
      removeTyping();

      // Jangan simpan pesan yang gagal dikirim
      // sebagai bagian dari konteks percakapan.
      conversation.pop();

      userBubble.remove();

      if (error.name === "AbortError") {
        showError(
          "Respons AI terlalu lama. Silakan coba lagi."
        );
      } else {
        showError(
          error.message ||
          "Terjadi kesalahan koneksi. Silakan coba lagi."
        );
      }

    } finally {
      clearTimeout(timeout);
      setLoading(false);
      chatInput.focus();
    }
  }

  // ==========================================
  // CHAT FORM
  // ==========================================

  chatForm.addEventListener("submit", event => {
    event.preventDefault();
    sendMessage(chatInput.value);
  });

  chatInput.addEventListener("input", () => {
    characterCount.textContent =
      `${chatInput.value.length} / ${MAX_MESSAGE_LENGTH}`;

    chatInput.style.height = "auto";

    chatInput.style.height =
      `${Math.min(chatInput.scrollHeight, 120)}px`;
  });

  chatInput.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      chatForm.requestSubmit();
    }
  });

  // ==========================================
  // SUGGESTION BUTTONS
  // ==========================================

  document.addEventListener("click", event => {
    const button = event.target.closest("[data-prompt]");

    if (!button) return;

    const prompt = button.dataset.prompt;

    if (prompt) {
      sendMessage(prompt);
    }
  });

  // ==========================================
  // NEW CHAT
  // ==========================================

  newChatButton.addEventListener("click", () => {
    if (isLoading) return;

    conversation.length = 0;

    hideError();

    chatMessages.innerHTML = `
      <div class="welcome-message" id="welcome-message">

        <div class="welcome-orb">
          <i data-lucide="sparkles"></i>
        </div>

        <span class="welcome-kicker">
          A LITTLE SUPPORT GOES A LONG WAY
        </span>

        <h2>
          Hey there!<br>
          How are you feeling today?
        </h2>

        <p>
          Aku di sini buat bantu kamu memahami kebiasaan
          sehat dan menemukan cara sederhana untuk merawat diri.
        </p>

        <div class="suggestion-grid">

          <button
            class="suggestion-card"
            type="button"
            data-prompt="Bagaimana cara menjaga pola makan yang lebih sehat?"
          >
            <span class="suggestion-icon nutrition">
              <i data-lucide="apple"></i>
            </span>
            <span>
              <strong>Healthy eating</strong>
              <small>Tips pola makan sehat</small>
            </span>
            <i data-lucide="arrow-up-right"></i>
          </button>

          <button
            class="suggestion-card"
            type="button"
            data-prompt="Apa yang bisa aku lakukan agar kualitas tidurku lebih baik?"
          >
            <span class="suggestion-icon sleep">
              <i data-lucide="moon"></i>
            </span>
            <span>
              <strong>Better sleep</strong>
              <small>Bangun rutinitas tidur</small>
            </span>
            <i data-lucide="arrow-up-right"></i>
          </button>

          <button
            class="suggestion-card"
            type="button"
            data-prompt="Aku ingin mulai rutin berolahraga. Bagaimana cara memulainya?"
          >
            <span class="suggestion-icon activity">
              <i data-lucide="footprints"></i>
            </span>
            <span>
              <strong>Daily movement</strong>
              <small>Mulai aktif bergerak</small>
            </span>
            <i data-lucide="arrow-up-right"></i>
          </button>

          <button
            class="suggestion-card"
            type="button"
            data-prompt="Aku sedang merasa stres. Apa langkah sederhana yang bisa membantu?"
          >
            <span class="suggestion-icon mind">
              <i data-lucide="heart-handshake"></i>
            </span>
            <span>
              <strong>Mindfulness</strong>
              <small>Kelola stres harian</small>
            </span>
            <i data-lucide="arrow-up-right"></i>
          </button>

        </div>
      </div>
    `;

    refreshIcons();

    chatInput.value = "";
    characterCount.textContent = "0 / 2000";
    chatInput.style.height = "auto";

    chatInput.focus();
  });

  // ==========================================
  // INITIALIZATION
  // ==========================================

  refreshIcons();

});
