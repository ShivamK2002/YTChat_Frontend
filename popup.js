// popup.js

const chatWindow = document.getElementById('chat-window');
const questionInput = document.getElementById('question-input');
const sendButton = document.getElementById('send-button');
const loadingDiv = document.getElementById('loading');
const currentVideoIdSpan = document.getElementById('current-video-id');

let currentVideoId = '';

// IMPORTANT: Ensure this URL is correct for your FastAPI backend
// If running locally, it's typically http://localhost:8000
const BACKEND_URL = "https://ytchat-backend.onrender.com";

// --- Utility Functions ---

/**
 * Adds a message to the chat window.
 * @param {string} sender - 'You' or 'AI'
 * @param {string} message - The message content
 * @param {string} type - 'user-message' or 'ai-message' for styling
 */
function addMessageToChat(sender, message, type) {
    const messageContainer = document.createElement('div');
    messageContainer.classList.add('message-container');

    const messageContent = document.createElement('div');
    messageContent.classList.add('message-content');
    messageContent.textContent = message; // Use innerHTML to allow for basic formatting if AI sends it

    const messageWrapper = document.createElement('div');
    messageWrapper.classList.add('message', type);
    messageWrapper.appendChild(messageContainer); // Wrap container in type class for flex alignment

    if (type === 'user-message') {
        messageContainer.appendChild(messageContent);
    } else {
        messageContainer.appendChild(messageContent);
    }

    chatWindow.appendChild(messageWrapper);
    chatWindow.scrollTop = chatWindow.scrollHeight; // Scroll to bottom
}

/**
 * Gets the YouTube video ID from the URL of the currently active tab.
 * @returns {Promise<string|null>} The video ID or null if not a YouTube video page.
 */
async function getYouTubeVideoId() {
    return new Promise((resolve) => {
        chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
            const currentTab = tabs[0];
            if (currentTab && currentTab.url) {
                const url = new URL(currentTab.url);
                if (url.hostname === "www.youtube.com" && url.pathname === "/watch") {
                    resolve(url.searchParams.get('v'));
                } else {
                    resolve(null);
                }
            } else {
                resolve(null);
            }
        });
    });
}

// --- Main Interaction Logic ---

/**
 * Sends a question to the FastAPI backend and displays the response.
 * @param {string} videoId - The YouTube video ID.
 * @param {string} question - The user's question.
 */
async function askBackend(videoId, question) {
    loadingDiv.style.display = 'block';
    addMessageToChat("AI", "Asking the RAG system...", 'ai-message');

    try {
        const response = await fetch(`${BACKEND_URL}/ask`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                video_id: videoId,
                question: question
            })
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ message: `Unknown error: ${response.statusText}` }));
            const errorMessage = errorData.answer || errorData.detail || `Backend error: ${response.status}`;
            throw new Error(errorMessage);
        }

        const data = await response.json();
        const aiResponse = data.answer || "No answer from AI.";
        addMessageToChat("AI", aiResponse, 'ai-message');

    } catch (error) {
        console.error("Error communicating with backend:", error);
        addMessageToChat("AI", `An error occurred: ${error.message}. Is your backend running at ${BACKEND_URL}?`, 'ai-message');
    } finally {
        loadingDiv.style.display = 'none';
    }
}

// --- Event Listeners ---

sendButton.addEventListener('click', async () => {
    const question = questionInput.value.trim();
    if (!question) return;

    if (!currentVideoId) {
        addMessageToChat("AI", "Please navigate to a YouTube video page first.", 'ai-message');
        return;
    }

    addMessageToChat("You", question, 'user-message');
    questionInput.value = ''; // Clear input field
    await askBackend(currentVideoId, question);
});

questionInput.addEventListener('keypress', (event) => {
    if (event.key === 'Enter') {
        sendButton.click();
    }
});

// --- Initialization ---

(async () => {
    currentVideoId = await getYouTubeVideoId();
    if (currentVideoId) {
        currentVideoIdSpan.textContent = currentVideoId;
        addMessageToChat("AI", `Ready to chat about video: <a href="https://www.youtube.com/watch?v=${currentVideoId}" target="_blank">${currentVideoId}</a>`, 'ai-message');
        addMessageToChat("AI", "Note: Transcript loading and processing happens on the backend with your first question.", 'ai-message');
    } else {
        currentVideoIdSpan.textContent = "Not on a YouTube video page.";
        addMessageToChat("AI", "Please navigate to a YouTube video page to use YTChat.", 'ai-message');
    }
})();