// ─── Load saved API key ───────────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  chrome.storage.sync.get(["apiKey"], (result) => {
    if (result.apiKey) {
      document.getElementById("key").value = result.apiKey;
    }
  });
});

// ─── Save API key ─────────────────────────────────────────────────────────────
document.getElementById("save").onclick = () => {
  const apiKey = document.getElementById("key").value.trim();
  chrome.storage.sync.set({ apiKey }, () => {
    setStatus("✅ Key saved!");
    setTimeout(() => setStatus("Ready ✨"), 1500);
  });
};

// ─── Dyslexic Font ────────────────────────────────────────────────────────────
document.getElementById("dyslexic").onclick = () => {
  sendToTab("DYSLEXIC_FONT", "🅞 Dyslexic font applied!");
};

// ─── Orange Ruler ─────────────────────────────────────────────────────────────
document.getElementById("ruler").onclick = () => {
  sendToTab("TOGGLE_RULER", "📏 Ruler toggled!");
};

// ─── Summarize Page ───────────────────────────────────────────────────────────
document.getElementById("summarize").onclick = () => {
  sendToTab("SUMMARIZE", "⏳ Summarizing...");
};

// ─── Restore Original ─────────────────────────────────────────────────────────
document.getElementById("restore").onclick = () => {
  sendToTab("RESTORE", "🔄 Original restored!");
};

// ─── Core helper ─────────────────────────────────────────────────────────────
async function sendToTab(action, successMsg) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  // First try: direct message (works if content.js already running)
  chrome.tabs.sendMessage(tab.id, { action }, (response) => {
    if (chrome.runtime.lastError) {
      // Second try: inject via background then retry
      chrome.runtime.sendMessage(
        { action, targetTabId: tab.id },
        (res) => {
          if (chrome.runtime.lastError || (res && res.error)) {
            setStatus("⚠️ Please refresh the page first, then try again.");
          } else {
            setStatus(successMsg);
          }
        }
      );
    } else {
      setStatus(successMsg);
    }
  });
}

function setStatus(msg) {
  document.getElementById("status").textContent = msg;
}