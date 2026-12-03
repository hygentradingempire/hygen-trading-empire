(() => {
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
    const section = document.getElementById(link.hash.slice(1));
    if (section) {
      section.setAttribute("tabindex", "-1");
      section.focus({ preventScroll: true });
    }
    setMenu(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && navigation.hasAttribute("data-open")) {
      setMenu(false);
      menu.focus();
    }
  });

  const form = find("inquiry");
  const topic = find("topic");
  const name = find("inquiry-name");
  const question = find("message");
  const draft = find("draft");
  const draftText = find("draft-text");
  const send = find("send");
  const status = find("status");
  const hasEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email);
  const hasWhatsApp = /^[1-9]\d{6,14}$/.test(contact.whatsapp);

  find("contact-form").hidden = false;
  if (hasEmail || hasWhatsApp) {
    find("contact-hint").textContent = "Prepare an inquiry and send it when you’re ready.";
  }

  const resetDraft = () => {
    draft.hidden = true;
    draftText.value = "";
    status.textContent = "";
  };

  for (const link of document.querySelectorAll("[data-topic]")) {
    link.addEventListener("click", () => {
      topic.value = link.dataset.topic;
      resetDraft();
      name.focus({ preventScroll: true });
    });
  }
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

    if (hasWhatsApp) {
      send.href = "https://wa.me/" + contact.whatsapp + "?text=" + encodeURIComponent(message);
      send.textContent = "Open WhatsApp";
    } else if (hasEmail) {
      send.href = "mailto:" + contact.email + "?subject=" + encodeURIComponent("Hygen inquiry: " + topic.value) + "&body=" + encodeURIComponent(message);
      send.textContent = "Open email";
    }
    send.hidden = !(hasWhatsApp || hasEmail);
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
