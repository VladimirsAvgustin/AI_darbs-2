document.addEventListener('DOMContentLoaded', () => {
    const chatbotToggler = document.querySelector(".chatbot-toggler");
    const closeBtn = document.querySelector(".close-btn");
    const chatbox = document.querySelector(".chatbox");
    const chatInput = document.querySelector(".chat-input textarea");
    const sendChatBtn = document.querySelector(".chat-input span");

    // 1. SOLIS: Izveidot mainīgo sarunas vēstures glabāšanai.
    // conversationHistory will store messages as objects with the shape:
    // { role: 'system' | 'user' | 'assistant', content: 'text' }
    // We keep a rolling window (maxHistory) to avoid sending excessively long payloads.
    const conversationHistory = [];
    const maxHistory = 20; // keep last 20 messages by default

    const createChatLi = (message, className) => {
        const chatLi = document.createElement("li");
        chatLi.classList.add("chat", className);
        let chatContent = className === "outgoing" ? `<p></p>` : `<span class="material-symbols-outlined">smart_toy</span><p></p>`;
        chatLi.innerHTML = chatContent;
        chatLi.querySelector("p").textContent = message;
        return chatLi;
    }

    // 2. SOLIS: Implementēt funkciju, kas sazinās ar serveri.
    const generateResponse = async (incomingChatLi) => {
        const API_URL = "/chatbot"; // backend endpoint (Flask route) expected to accept POST JSON
        const messageElement = incomingChatLi.querySelector("p");

        // Build payload: include a copy of the conversation history (trimmed) and indicate it's a chat request.
        // The backend service (when implemented) should accept something like: { messages: [ {role, content}, ... ] }
        const messagesToSend = conversationHistory.slice(-maxHistory);

        const requestBody = {
            messages: messagesToSend
        };

        const requestOptions = {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(requestBody)
        };

        // Update UI to show that a request is in-flight (optional subtle UX improvement)
        messageElement.textContent = "Thinking...";

        try {
            const resp = await fetch(API_URL, requestOptions);
            if (!resp.ok) {
                // Backend returned an error status
                const text = await resp.text();
                messageElement.textContent = `Error: ${resp.status} ${resp.statusText}`;
                console.error("Chatbot fetch error:", resp.status, text);
                // Add assistant error message into history so future requests are aware
                conversationHistory.push({ role: "assistant", content: `Error: ${resp.status} ${resp.statusText}` });
                return;
            }

            // Expect JSON response like: { response: "..." } or { message: "..." }
            const data = await resp.json();
            const botReply = data.response ?? data.message ?? "(No response)";

            // 1) Update the UI with the chatbot reply
            messageElement.textContent = botReply;

            // 2) Add the assistant reply to the conversation history
            conversationHistory.push({ role: "assistant", content: botReply });
        } catch (error) {
            // Network or parsing error
            console.error("Chatbot request failed:", error);
            messageElement.textContent = "Network error. Please try again.";
            conversationHistory.push({ role: "assistant", content: "Network error. Please try again." });
        }
    }

    const handleChat = () => {
        const userMessage = chatInput.value.trim();
        if(!userMessage) return;

        chatInput.value = "";
        chatInput.style.height = `auto`;

        chatbox.appendChild(createChatLi(userMessage, "outgoing"));
        chatbox.scrollTo(0, chatbox.scrollHeight);
        
        // 3. SOLIS: Pievienot lietotāja ziņu mainīgajā sarunas vēstures glabāšanai
        // We push the user's message using the agreed-upon format.
        conversationHistory.push({ role: 'user', content: userMessage });
        // Trim history if it's too long
        if (conversationHistory.length > maxHistory) {
            conversationHistory.splice(0, conversationHistory.length - maxHistory);
        }
        
        setTimeout(() => {
            const incomingChatLi = createChatLi("Thinking...", "incoming");
            chatbox.appendChild(incomingChatLi);
            chatbox.scrollTo(0, chatbox.scrollHeight);
            generateResponse(incomingChatLi);
        }, 600);
    }

    chatInput.addEventListener("input", () => {
        chatInput.style.height = `auto`;
        chatInput.style.height = `${chatInput.scrollHeight}px`;
    });

    chatInput.addEventListener("keydown", (e) => {
        if(e.key === "Enter" && !e.shiftKey && window.innerWidth > 800) {
            e.preventDefault();
            handleChat();
        }
    });

    sendChatBtn.addEventListener("click", handleChat);
    closeBtn.addEventListener("click", () => document.body.classList.remove("show-chatbot"));
    chatbotToggler.addEventListener("click", () => document.body.classList.toggle("show-chatbot"));
});