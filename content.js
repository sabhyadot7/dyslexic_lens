let originalContent = "";
let originalText = "";
let currentSimplifiedText = "";
let speechInstance = null;
let ruler = null;

// ✅ Action Listener
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "DYSLEXIC_FONT") {
    toggleDyslexicFont(); 
  }
  
  if (request.action === "SUMMARIZE") {
    simplifyPage(); 
  }

  if (request.action === "TOGGLE_RULER") {
    toggleRuler(); 
  }

  if (request.action === "RESTORE") {
    stopReading();
    if (originalContent) {
      document.body.innerHTML = originalContent;
      originalContent = ""; 
    }
    const float = document.getElementById("dl-float-controls");
    if (float) float.remove();
  }
  sendResponse({status: "success"});
});

// --- LIGHT INTERVENTION: FONT + ADVANCED AUDIO ---
function toggleDyslexicFont() {
  let styleTag = document.getElementById("dyslexia-font-style");
  let floatControls = document.getElementById("dl-float-controls");

  if (!styleTag) {
    // 1. Inject the Lexend Font
    styleTag = document.createElement("style");
    styleTag.id = "dyslexia-font-style";
    styleTag.innerHTML = `
      @import url('https://fonts.googleapis.com/css2?family=Lexend:wght@400;500&display=swap');
      * { font-family: 'Lexend', sans-serif !important; letter-spacing: 0.03em !important; line-height: 1.6 !important; }
    `;
    document.head.appendChild(styleTag);

    // 2. Inject Enhanced Floating Bar (Speed + Play + Stop)
    floatControls = document.createElement("div");
    floatControls.id = "dl-float-controls";
    floatControls.style.cssText = `
      position: fixed; top: 20px; right: 20px; z-index: 2147483647;
      background: #fff; padding: 15px; border-radius: 12px;
      box-shadow: 0 10px 30px rgba(0,0,0,0.2); border-top: 4px solid #FF8C00;
      display: flex; align-items: center; gap: 15px; font-family: 'Lexend', sans-serif;
    `;
    floatControls.innerHTML = `
      <div style="display: flex; flex-direction: column; gap: 5px;">
        <span style="font-size: 12px; font-weight: bold; color: #FF8C00;">🔊 Reading Assistant</span>
        <div style="display: flex; align-items: center; gap: 10px;">
          <button id="float-read" style="padding: 8px 15px; cursor: pointer; background: #4CAF50; color: white; border: none; border-radius: 6px; font-weight: bold;">Play</button>
          <button id="float-stop" style="padding: 8px 15px; cursor: pointer; background: #E53935; color: white; border: none; border-radius: 6px; font-weight: bold;">Stop</button>
          
          <div style="display: flex; align-items: center; gap: 5px; background: #f0f0f0; padding: 5px 10px; border-radius: 6px;">
            <label style="font-size: 11px; font-weight: bold;">Speed:</label>
            <input type="range" id="float-speed" min="0.5" max="1.5" step="0.1" value="1.0" style="width: 60px; accent-color: #FF8C00;">
          </div>
          <button id="float-close" style="background: none; border: none; font-size: 18px; cursor: pointer; margin-left: 5px;">✕</button>
        </div>
      </div>
    `;
    document.body.appendChild(floatControls);

    // 3. Setup Listeners for the Floating Bar
    const floatSpeed = document.getElementById("float-speed");
    document.getElementById("float-read").onclick = () => readText(document.body.innerText, floatSpeed.value, false);
    document.getElementById("float-stop").onclick = () => stopReading();
    document.getElementById("float-close").onclick = () => {
        floatControls.remove();
        if (styleTag) styleTag.remove();
        stopReading();
    };

  } else {
    styleTag.remove();
    if (floatControls) floatControls.remove();
    stopReading();
  }
}

// --- DEEP INTERVENTION: AI SIMPLIFICATION ---
async function simplifyPage() {
  if (!originalContent) {
    originalContent = document.body.innerHTML; 
    originalText = document.body.innerText; 
  }

  showLoading("⏳ Rabbit is simplifying the page, please wait...");

  let chunks = splitIntoChunks(originalText, 2000);
  let simplifiedParts = [];

  for (let i = 0; i < chunks.length; i++) {
    const textElement = document.querySelector('.loading-text');
    if (textElement) {
      textElement.innerText = `⏳ Rabbit is processing part ${i + 1} of ${chunks.length}...`;
    }
    let simplified = await getSimplifiedText(chunks[i]);
    simplifiedParts.push(simplified);
  }

  currentSimplifiedText = simplifiedParts.join("\n\n---\n\n");

  document.body.innerHTML = `
    <div id="dl-container" style="padding: 40px 12%; width: 100%; box-sizing: border-box; font-family: 'Lexend', sans-serif; line-height: 1.9; background-color: #FDFBF7; color: #333; min-height: 100vh; transition: all 0.3s ease; margin: 0;">
      <div id="dl-controls" style="position: sticky; top: 10px; background: #fff; padding: 20px; border-radius: 15px; box-shadow: 0 10px 30px rgba(0,0,0,0.1); margin-bottom: 30px; z-index: 10000; border-top: 6px solid #FF8C00;">
        <h2 style="color: #E65100; margin: 0 0 15px 0; font-size: 22px;">✨ Simplified Workspace</h2>
        <div style="display: flex; align-items: center; gap: 15px; flex-wrap: wrap;">
          <button id="read-btn" style="padding: 10px 18px; cursor: pointer; background: #4CAF50; color: white; border: none; border-radius: 8px; font-weight: bold;">🔊 Read</button>
          <button id="stop-btn" style="padding: 10px 18px; cursor: pointer; background: #E53935; color: white; border: none; border-radius: 8px; font-weight: bold;">⏹️ Stop</button>
          <div style="display: flex; align-items: center; gap: 8px; background: #f5f5f5; padding: 8px 12px; border-radius: 8px;">
            <label style="font-size: 12px; font-weight: bold; color: #555;">Size:</label>
            <input type="range" id="font-size-slider" min="16" max="42" value="24" style="accent-color: #FF8C00; width: 90px;">
          </div>
          <div style="display: flex; gap: 8px; margin-left: auto;">
            <input type="color" id="theme-picker" value="#FDFBF7" style="border: none; width: 30px; height: 30px; cursor: pointer; background: none;">
          </div>
        </div>
      </div>
      <div id="text-container" style="background: transparent; padding: 20px 0; font-size: 24px; white-space: pre-wrap; transition: all 0.2s;">${currentSimplifiedText}</div>
    </div>
  `;
  attachSimplifiedListeners();
}

function attachSimplifiedListeners() {
  document.getElementById("font-size-slider").addEventListener("input", (e) => {
    document.getElementById("text-container").style.fontSize = e.target.value + "px";
  });
  document.getElementById("read-btn").addEventListener("click", () => readText(currentSimplifiedText, 1.0, true));
  document.getElementById("stop-btn").addEventListener("click", () => stopReading());
}

// ✅ SMART RULER (Warm Amber)
function toggleRuler() {
  const existingRuler = document.getElementById("dyslexia-ruler");
  if (existingRuler) { existingRuler.remove(); ruler = null; return; }
  ruler = document.createElement("div");
  ruler.id = "dyslexia-ruler"; 
  ruler.style.cssText = `position: fixed; height: 55px; width: 100%; background: rgba(255, 140, 0, 0.25); border-top: 3px solid #FF8C00; border-bottom: 3px solid #FF8C00; pointer-events: none; z-index: 10001; top: 50%;`;
  document.body.appendChild(ruler);
  window.addEventListener("mousemove", (e) => { if (ruler) ruler.style.top = (e.clientY - 27) + "px"; });
}

// --- UNIVERSAL AUDIO PLAYBACK (With Selective Highlighting) ---
function readText(text, rate, allowHighlight) {
  stopReading();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = rate;
  const container = document.getElementById("text-container");
  
  // Only apply visual highlighting if in "Simplified Mode" (to avoid breaking original site layouts)
  utterance.onboundary = (event) => {
    if (event.name === 'word' && allowHighlight && container) {
      const idx = event.charIndex;
      const len = event.charLength || (text.indexOf(' ', idx) - idx);
      container.innerHTML = `${text.substring(0, idx)}<mark style="background:#FF8C00; color:white; border-radius:3px; padding:0 3px;">${text.substring(idx, idx+len)}</mark>${text.substring(idx+len)}`;
    }
  };
  utterance.onend = () => { if (container) container.innerHTML = text; };
  speechInstance = utterance;
  window.speechSynthesis.speak(utterance);
}

function stopReading() {
  window.speechSynthesis.cancel();
  const container = document.getElementById("text-container");
  if (container) container.innerHTML = currentSimplifiedText;
}

// --- UTILS ---
function showLoading(message) {
  document.body.innerHTML = `<div class="loading-container"><div class="rabbit-scene"><div class="rabbit"></div></div><div class="loading-text">${message}</div></div>`;
}

function splitIntoChunks(text, chunkSize) {
  let sentences = text.match(/[^.!?\n]+[.!?\n]+/g) || [text];
  let chunks = [], current = "";
  for (let s of sentences) {
    if ((current + s).length > chunkSize) { chunks.push(current.trim()); current = s; }
    else current += " " + s;
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

async function getSimplifiedText(text) {
  try {
    let response = await fetch("http://localhost:5000/simplify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: text })
    });
    let data = await response.json();
    return data.result;
  } catch (error) { return "⚠️ Error simplifying."; }
}