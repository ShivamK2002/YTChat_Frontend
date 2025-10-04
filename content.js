let chatBtn = document.createElement("button");
chatBtn.innerText = "ytChat";
chatBtn.id = "ytChatBtn";
chatBtn.style = `
    position: fixed; bottom: 100px; right: 20px; z-index: 9999;
    background: #FF0000; color: white; border: none; padding: 10px 20px;
    border-radius: 8px; cursor: pointer;
`;
document.body.appendChild(chatBtn);

chatBtn.addEventListener("click", () => {
    let videoId = new URLSearchParams(window.location.search).get("v");
    if (!videoId) alert("No video detected!");
    else chrome.storage.local.set({ videoId });
});
