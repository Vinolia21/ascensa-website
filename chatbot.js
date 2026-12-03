/* ==========================================
   ASCENSA VIRTUAL CONSULTANT
   Guided consultation + optional Gemini help
========================================== */

(() => {
  const messages = document.getElementById("chat-messages");
  const options = document.getElementById("chat-options");
  const form = document.getElementById("chat-form");
  const input = document.getElementById("chat-input");
  const sendButton = document.getElementById("chat-send");
  const restartButton = document.getElementById("restart-chat");

  if (!messages || !options || !form || !input || !sendButton) return;

  const WHATSAPP_NUMBER = "27660841117";

  const questions = {
    "Websites and business setup": [
      "Is this a completely new website, or do you already have a website that needs improvement?",
      "What is the main purpose of the website? For example, presenting your business, displaying services, selling products, taking bookings or something else?",
      "Which features do you need? For example, contact forms, a gallery, online payments, bookings, an online store or a chatbot?",
      "Do you already have a domain name, logo, business text and images?",
      "Would you also like help with hosting, professional business email or ongoing website maintenance?"
    ],

    "IT support": [
      "What device or technology do you need help with? For example, a desktop computer, laptop, printer or software.",
      "Please describe the problem you are experiencing.",
      "When did the problem start, and is the device or software still usable?",
      "Have you already tried anything to resolve the issue?",
      "Would you prefer remote guidance or an assessment to determine whether in-person support is needed?"
    ],

    "Brand and design": [
      "Is this a new brand, or are you updating an existing business identity?",
      "Which design services do you need? For example, a logo, business cards, flyers, posters or video invitations.",
      "Do you already have a logo, brand colours or design examples you would like us to consider?",
      "Who is the target audience for this design?",
      "Will the final design mainly be used digitally, printed, or both?"
    ],

    "Social media marketing": [
      "Which platforms are you interested in? For example, Facebook, Instagram, TikTok or WhatsApp Business.",
      "Do you already have business pages on those platforms?",
      "What type of assistance do you need: page setup, profile branding, content, advertising or ongoing management?",
      "Who are you trying to reach, and what would you like your social media presence to achieve?",
      "Do you have existing brand images, logos or content that we can work with?"
    ],

    "New business starter pack": [
      "Have you already registered or started your business, or are you still preparing to launch?",
      "Do you need all the starter pack items: logo design, business cards, domain and business email, and social media page setup?",
      "Do you already have a business name, logo or preferred brand colours?",
      "Which social media platforms would you like your business to use?",
      "When would you ideally like your business to be ready to launch?"
    ],

    "Not sure yet": [
      "Tell me a little about your business or idea. What are you trying to achieve?",
      "What is the biggest challenge you are currently facing?",
      "Are you mainly looking for help with technology, your online presence, branding or marketing?"
    ]
  };

  let selectedService = "";
  let questionIndex = 0;
  let answers = [];
  let history = [];
  let stage = "choose-service";
  let isBusy = false;

  function addMessage(text, type = "assistant") {
    const bubble = document.createElement("div");
    bubble.className = `message ${type}-message`;

    if (type === "assistant") {
      const label = document.createElement("div");
      label.className = "message-label";
      label.textContent = "ASCENSA";
      bubble.appendChild(label);
    }

    const paragraph = document.createElement("p");
    paragraph.textContent = text;
    bubble.appendChild(paragraph);
    messages.appendChild(bubble);
    messages.scrollTop = messages.scrollHeight;
  }

  function showTyping() {
    const typing = document.createElement("div");
    typing.className = "chat-typing";
    typing.id = "chat-typing";
    typing.textContent = "Ascensa is preparing a response...";
    messages.appendChild(typing);
    messages.scrollTop = messages.scrollHeight;
  }

  function removeTyping() {
    document.getElementById("chat-typing")?.remove();
  }

  function setInput(enabled, placeholder = "Type your answer...") {
    input.disabled = !enabled;
    sendButton.disabled = !enabled;
    input.placeholder = placeholder;
  }

  function clearOptions() {
    options.replaceChildren();
  }

  function showServiceOptions() {
    clearOptions();
    setInput(false, "Choose a service to begin...");

    const availableServices = Object.keys(questions);

    availableServices.forEach(service => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "service-option";
      button.textContent = service === "Not sure yet"
        ? "I'm not sure yet"
        : service;

      button.addEventListener("click", () => chooseService(service));
      options.appendChild(button);
    });
  }

  function chooseService(service) {
    selectedService = service;
    questionIndex = 0;
    answers = [];
    history = [];
    stage = "consultation";

    clearOptions();
    addMessage(service, "user");

    if (service === "Not sure yet") {
      addMessage("That's completely fine. I'll ask a few questions to understand what you are trying to achieve.");
    } else {
      addMessage(`Great. Let's discuss ${service}. I'll ask a few questions so that Ascensa can understand your requirements.`);
    }

    askNextQuestion();
  }

  function askNextQuestion() {
    const serviceQuestions = questions[selectedService] || [];

    if (questionIndex < serviceQuestions.length) {
      addMessage(serviceQuestions[questionIndex]);
      setInput(true);
      input.focus();
      return;
    }

    askContactDetails();
  }

  async function getAIHelp(userText) {
    const safeHistory = history.slice(-8);

    try {
      const response = await fetch("/.netlify/functions/gemini", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service: selectedService,
          message: userText,
          history: safeHistory,
          consultation: answers.map(item => ({
            question: item.question,
            answer: item.answer
          }))
        })
      });

      if (!response.ok) {
        throw new Error("AI service is unavailable");
      }

      const data = await response.json();
      return data.reply || "";
    } catch (error) {
      console.warn("Gemini assistant unavailable:", error.message);
      return "";
    }
  }

  async function processConsultationAnswer(answer) {
    const serviceQuestions = questions[selectedService] || [];
    const currentQuestion = serviceQuestions[questionIndex];

    answers.push({
      question: currentQuestion,
      answer
    });

    history.push({ role: "user", text: answer });

    questionIndex += 1;
    clearOptions();
    setInput(false, "Please wait...");

    // NEW: only ask Gemini when the customer asks a question
    let aiReply = "";
    if (answer.includes("?")) {
      showTyping();
      aiReply = await getAIHelp(answer);
      removeTyping();
    }

    if (aiReply) {
      addMessage(aiReply);
      history.push({ role: "assistant", text: aiReply });
    }

    askNextQuestion();
  }

  function askContactDetails() {
    stage = "contact-name";
    addMessage("Thank you. Now let's prepare your enquiry. What is your name?");
    setInput(true, "Enter your name...");
    input.focus();
  }

  function showSummary() {
    stage = "summary";
    setInput(false, "Review your consultation below");
    clearOptions();

    const summary = document.createElement("div");
    summary.className = "chat-summary";

    const heading = document.createElement("h3");
    heading.textContent = "Review your enquiry";
    summary.appendChild(heading);

    const details = [
      ["Service", selectedService],
      ["Name", answers.contactName],
      ["Phone / WhatsApp", answers.phone],
      ["Email", answers.email || "Not provided"]
    ];

    details.forEach(([label, value]) => {
      const p = document.createElement("p");
      p.textContent = `${label}: ${value}`;
      summary.appendChild(p);
    });

    answers
      .filter(item => item.question)
      .forEach(item => {
        const p = document.createElement("p");
        p.textContent = `${item.question}\n${item.answer}`;
        summary.appendChild(p);
      });

    const consentLabel = document.createElement("label");
    consentLabel.className = "consent-line";

    const consent = document.createElement("input");
    consent.type = "checkbox";
    consent.id = "consultation-consent";

    const consentText = document.createElement("span");
    consentText.textContent =
      "I have reviewed this enquiry and agree to share these details with Ascensa so the team can respond to my request.";

    consentLabel.append(consent, consentText);
    summary.appendChild(consentLabel);

    const actions = document.createElement("div");
    actions.className = "chat-summary-actions";

    const send = document.createElement("button");
    send.type = "button";
    send.className = "chat-action-button primary";
    send.textContent = "Continue to WhatsApp";
    send.addEventListener("click", () => sendToWhatsApp());

    const restart = document.createElement("button");
    restart.type = "button";
    restart.className = "chat-action-button";
    restart.textContent = "Start again";
    restart.addEventListener("click", resetChat);

    actions.append(send, restart);
    summary.appendChild(actions);

    messages.appendChild(summary);
    messages.scrollTop = messages.scrollHeight;

    addMessage("Please review the summary. Nothing is shared with Ascensa until you choose to continue to WhatsApp.");
  }

  function sendToWhatsApp() {
    const consent = document.getElementById("consultation-consent");

    if (!consent?.checked) {
      addMessage("Please tick the consent box before continuing.");
      return;
    }

    const lines = [
      "Hello Ascensa, I completed a virtual consultation.",
      "",
      `Name: ${answers.contactName}`,
      `Phone: ${answers.phone}`,
      `Email: ${answers.email || "Not provided"}`,
      `Service: ${selectedService}`,
      "",
      "Consultation details:"
    ];

    answers
      .filter(item => item.question)
      .forEach(item => {
        lines.push(`${item.question}\n${item.answer}`);
      });

    lines.push("", "Please review my enquiry and advise on the next steps.");

    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join("\n\n"))}`;
    window.open(url, "_blank", "noopener,noreferrer");

    addMessage("Your WhatsApp message is ready. Please check it and press Send in WhatsApp to share your enquiry with Ascensa.");
  }

  function handleContactAnswer(answer) {
    if (stage === "contact-name") {
      answers.contactName = answer;
      stage = "contact-phone";
      addMessage("Thank you. What phone or WhatsApp number can Ascensa use to contact you?");
      setInput(true, "Enter your phone number...");
      return;
    }

    if (stage === "contact-phone") {
      answers.phone = answer;
      stage = "contact-email";
      addMessage("What email address should we use? You can type 'skip' if you prefer not to provide one.");
      setInput(true, "Enter email or type skip...");
      return;
    }

    if (stage === "contact-email") {
      answers.email = answer.toLowerCase() === "skip" ? "" : answer;

      if (answers.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(answers.email)) {
        addMessage("That email address doesn't look valid. Please enter it again, or type 'skip'.");
        setInput(true, "Enter a valid email or type skip...");
        return;
      }

      showSummary();
    }
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();

    if (isBusy || input.disabled) return;

    const answer = input.value.trim();
    if (!answer) return;

    input.value = "";
    addMessage(answer, "user");

    if (stage === "consultation") {
      isBusy = true;
      await processConsultationAnswer(answer);
      isBusy = false;
      return;
    }

    if (stage.startsWith("contact-")) {
      handleContactAnswer(answer);
    }
  });

  function resetChat() {
    selectedService = "";
    questionIndex = 0;
    answers = [];
    history = [];
    stage = "choose-service";
    isBusy = false;

    messages.replaceChildren();
    addMessage("Welcome back! I'm the Ascensa Virtual Consultant. What would you like help with?");
    showServiceOptions();
  }

  restartButton.addEventListener("click", resetChat);

  showServiceOptions();
})();
