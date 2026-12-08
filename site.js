(() => {
  if (document.body.hasAttribute("data-home")) {
    const oldPages = new Map(Object.entries({
      "#academy": "academy.html", "#mentorship": "mentorship.html",
      "#investors": "investors.html", "#trading": "trading.html",
      "#about": "about.html", "#enquire": "contact.html",
    }));
    const destination = oldPages.get(location.hash);
    if (destination) {
      location.replace(destination);
      return;
    }
  }

  // Insert the public embed URL from the company's Tawk.to Chat Widget settings.
  const liveChatEmbed = "https://embed.tawk.to/6b119b9c6006d23cf843b2ea/1k8ucfn5v";
  if (/^https:\/\/embed\.tawk\.to\/[a-f0-9]{24}\/[a-zA-Z0-9]+$/.test(liveChatEmbed)) {
    window.Tawk_API = window.Tawk_API || {};
    window.Tawk_LoadStart = new Date();
    const chat = document.createElement("script");
    chat.src = liveChatEmbed;
    chat.crossOrigin = "anonymous";
    chat.charset = "UTF-8";
    chat.async = true;
    document.head.append(chat);
  }

  // Set a verified business email or a WhatsApp number with country code (digits only).
  const contact = { email: "Hygentradingempire@gmail.com", whatsapp: "2347015337619" };
  const find = (id) => document.getElementById(id);
  const menu = document.querySelector(".menu-toggle");
  const navigation = find("navigation");
  const setMenu = (open) => {
    menu.setAttribute("aria-expanded", String(open));
    navigation.toggleAttribute("data-open", open);
  };

  document.documentElement.classList.add("enhanced");
  menu.addEventListener("click", () => setMenu(!navigation.hasAttribute("data-open")));
  navigation.addEventListener("click", (event) => {
    const link = event.target.closest("a");
    if (!link || !navigation.hasAttribute("data-open")) return;
    setMenu(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && navigation.hasAttribute("data-open")) {
      setMenu(false);
      menu.focus();
    }
  });

  const promo = find("company-promo");
  if (promo) {
    const loadVideo = find("load-promo");
    const download = find("download-promo");
    const message = find("promo-status");
    const partCount = 64;
    loadVideo.hidden = false;
    loadVideo.addEventListener("click", async () => {
      loadVideo.disabled = true;
      message.textContent = "Loading the company video…";
      try {
        const parts = [];
        for (let first = 0; first < partCount; first += 12) {
          const batch = await Promise.all(Array.from({ length: Math.min(12, partCount - first) }, async (_, offset) => {
            const part = String(first + offset).padStart(2, "0");
            const response = await fetch("assets/promo/part-" + part + ".bin?v=hygen-no-fx");
            if (!response.ok) throw new Error("Video unavailable");
            return response.arrayBuffer();
          }));
          parts.push(...batch);
        }
        const source = URL.createObjectURL(new Blob(parts, { type: "video/mp4" }));
        promo.src = source;
        promo.controls = true;
        download.href = source;
        download.hidden = false;
        loadVideo.hidden = true;
        message.textContent = "";
        promo.focus();
        try { await promo.play(); }
        catch { message.textContent = "Video ready. Tap play on the player to start."; }
      } catch {
        message.textContent = "Couldn’t load the video. Please try again.";
        loadVideo.disabled = false;
      }
    });
  }

  const form = find("inquiry");
  if (!form) return;
  const topic = find("topic");
  const name = find("inquiry-name");
  const question = find("message");
  const draft = find("draft");
  const draftText = find("draft-text");
  const sendEmail = find("send-email");
  const sendWhatsApp = find("send-whatsapp");
  const status = find("status");
  const hasEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email);
  const hasWhatsApp = /^[1-9]\d{6,14}$/.test(contact.whatsapp);

  find("contact-form").hidden = false;

  const resetDraft = () => {
    draft.hidden = true;
    draftText.value = "";
    status.textContent = "";
  };

  const topics = new Map(Object.entries({
    classes: "Trading classes",
    mentorship: "Trading mentorship",
    "managed-accounts": "Managed accounts",
  }));
  const selectedTopic = topics.get(new URLSearchParams(location.search).get("topic"));
  if (selectedTopic) topic.value = selectedTopic;

  form.addEventListener("input", () => {
    name.setCustomValidity("");
    resetDraft();
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const visitor = name.value.trim();
    if (!visitor) {
      name.setCustomValidity("Enter your name.");
      name.reportValidity();
      return;
    }
    const message = [
      "Hello Hygen Trading Empire,",
      "My name is " + visitor + ". I’d like to ask about " + topic.value.toLowerCase() + ".",
      question.value.trim(),
      "Thank you."
    ].filter(Boolean).join("\n\n");
    draftText.value = message;

    if (hasEmail) {
      sendEmail.href = "mailto:" + contact.email + "?subject=" + encodeURIComponent("Hygen inquiry: " + topic.value)
        + "&body=" + encodeURIComponent(message.replace(/\r?\n/g, "\r\n"));
    }
    if (hasWhatsApp) {
      sendWhatsApp.href = "https://wa.me/" + contact.whatsapp + "?text=" + encodeURIComponent(message);
    }
    sendEmail.hidden = !hasEmail;
    sendWhatsApp.hidden = !hasWhatsApp;
    draft.hidden = false;
    draftText.focus();
    status.textContent = "Your message is ready.";
  });

  find("copy").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(draftText.value);
      status.textContent = "Message copied.";
    } catch {
      draftText.focus();
      draftText.select();
      status.textContent = "The message is selected. Copy it using your device’s copy command.";
    }
  });
})();
