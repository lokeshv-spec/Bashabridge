/**
 * Basha Bridge — ಭಾಷಾ ಸೇತುವೆ
 * Real-time multilingual translation for live calls (FREE — Google Translate)
 */

const WS_URL = 'ws://localhost:8765';
const RECONNECT_DELAY = 3000;

// ──────────────────────────────
// State
// ──────────────────────────────
let ws = null;
let reconnectTimer = null;
let callSeconds = 0;
let callTimer = null;
let isConnected = false;
let languages = {}; // key -> display name

const translatingMsg = { person1: null, person2: null };

// Speech recognition language code mapping (BCP-47)
const SPEECH_LANG_CODES = {
  english:   'en-US',
  hindi:     'hi-IN',
  kannada:   'kn-IN',
  tamil:     'ta-IN',
  telugu:    'te-IN',
  malayalam: 'ml-IN',
  marathi:   'mr-IN',
  bengali:   'bn-IN',
  gujarati:  'gu-IN',
  punjabi:   'pa-IN',
  odia:      'or-IN',
  assamese:  'as-IN',
  urdu:      'ur-IN',
  sanskrit:  'sa-IN',
  nepali:    'ne-NP',
  sindhi:    'sd-IN',
};

// ──────────────────────────────
// DOM refs
// ──────────────────────────────
const statusEl    = document.getElementById('connectionStatus');
const statusLabel = statusEl.querySelector('.status-label');
const durationEl  = document.getElementById('callDuration');
const messages1   = document.getElementById('messages1');
const messages2   = document.getElementById('messages2');
const input1      = document.getElementById('input1');
const input2      = document.getElementById('input2');
const send1       = document.getElementById('send1');
const send2       = document.getElementById('send2');
const mic1        = document.getElementById('mic1');
const mic2        = document.getElementById('mic2');
const avatar1     = document.getElementById('avatar1');
const avatar2     = document.getElementById('avatar2');
const toastEl     = document.getElementById('toast');
const langSelect1 = document.getElementById('langSelect1');
const langSelect2 = document.getElementById('langSelect2');

// ──────────────────────────────
// WebSocket
// ──────────────────────────────
function connect() {
  clearTimeout(reconnectTimer);
  ws = new WebSocket(WS_URL);

  ws.onopen = () => {
    isConnected = true;
    setStatus('connected', 'Connected');
    showToast('🌉 Bridge connected!');
    startCallTimer();
    // Request language list
    ws.send(JSON.stringify({ type: 'get_languages' }));
  };

  ws.onmessage = (event) => {
    const data = JSON.parse(event.data);
    handleServerMessage(data);
  };

  ws.onclose = () => {
    isConnected = false;
    setStatus('error', 'Disconnected');
    stopCallTimer();
    reconnectTimer = setTimeout(connect, RECONNECT_DELAY);
    showToast('⚠️ Reconnecting…');
  };

  ws.onerror = () => {
    setStatus('error', 'Error');
  };
}

function sendMessage(payload) {
  if (!isConnected) return false;
  ws.send(JSON.stringify(payload));
  return true;
}

// ──────────────────────────────
// Server message handler
// ──────────────────────────────
function handleServerMessage(data) {
  const { type, speaker } = data;

  if (type === 'languages') {
    languages = data.languages;
    populateLangSelect(langSelect1, 'kannada');
    populateLangSelect(langSelect2, 'english');
    return;
  }

  if (type === 'translating') {
    const targetPanel = speaker === 'person1' ? 'person2' : 'person1';
    showTranslatingIndicator(targetPanel);
    const av = speaker === 'person1' ? avatar1 : avatar2;
    av.classList.add('speaking');
    setTimeout(() => av.classList.remove('speaking'), 2000);
  }

  if (type === 'translation') {
    const { original, translated, sourceLang, targetLang } = data;

    const targetPanel = speaker === 'person1' ? 'person2' : 'person1';
    removeTranslatingIndicator(targetPanel);

    const srcLangName = languages[sourceLang] || sourceLang;
    const tgtLangName = languages[targetLang] || targetLang;

    // Show original in speaker's own panel
    const srcMessages = speaker === 'person1' ? messages1 : messages2;
    appendMessage(srcMessages, {
      original,
      originalLabel: `⬆ You said (${srcLangName})`,
      translated,
      translatedLabel: `→ Sent as ${tgtLangName}`,
    });

    // Show translation in listener's panel
    const tgtMessages = speaker === 'person1' ? messages2 : messages1;
    appendTranslation(tgtMessages, {
      translated,
      translatedLabel: `⬇ Translated to ${tgtLangName}`,
    });
  }

  if (type === 'error') {
    showToast('❌ ' + data.message);
  }
}

// ──────────────────────────────
// Language dropdown
// ──────────────────────────────
function populateLangSelect(selectEl, defaultKey) {
  selectEl.innerHTML = '';
  Object.entries(languages).forEach(([key, name]) => {
    const opt = document.createElement('option');
    opt.value = key;
    opt.textContent = name;
    if (key === defaultKey) opt.selected = true;
    selectEl.appendChild(opt);
  });
}

function getLang(panel) {
  return panel === 'person1' ? langSelect1.value : langSelect2.value;
}

function getOtherLang(panel) {
  return panel === 'person1' ? langSelect2.value : langSelect1.value;
}

// ──────────────────────────────
// Message rendering
// ──────────────────────────────
function clearEmptyState(container) {
  const es = container.querySelector('.empty-state');
  if (es) es.remove();
}

function appendMessage(container, { original, originalLabel, translated, translatedLabel }) {
  clearEmptyState(container);
  const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const group = document.createElement('div');
  group.className = 'message-group';
  group.innerHTML = `
    <div class="msg-bubble msg-original">
      <div class="msg-label">${escapeHtml(originalLabel)}</div>
      ${escapeHtml(original)}
    </div>
    <div class="translate-arrow"><span style="color:var(--bridge-color)">⬇ AI</span></div>
    <div class="msg-bubble msg-translated">
      <div class="msg-label">${escapeHtml(translatedLabel)}</div>
      ${escapeHtml(translated)}
    </div>
    <div class="msg-time">${time}</div>
  `;
  container.appendChild(group);
  container.scrollTop = container.scrollHeight;
}

function appendTranslation(container, { translated, translatedLabel }) {
  clearEmptyState(container);
  const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const group = document.createElement('div');
  group.className = 'message-group';
  group.innerHTML = `
    <div class="msg-bubble msg-translated" style="border-color:var(--bridge-color);background:rgba(162,89,255,0.06);">
      <div class="msg-label" style="color:var(--bridge-color)">${escapeHtml(translatedLabel)}</div>
      ${escapeHtml(translated)}
    </div>
    <div class="msg-time">${time}</div>
  `;
  container.appendChild(group);
  container.scrollTop = container.scrollHeight;
}

// ──────────────────────────────
// Translating indicator
// ──────────────────────────────
function showTranslatingIndicator(panelId) {
  const container = panelId === 'person1' ? messages1 : messages2;
  clearEmptyState(container);
  if (translatingMsg[panelId]) return;

  const el = document.createElement('div');
  el.className = 'translating-indicator message-group';
  el.innerHTML = `<div class="dot-typing"><span></span><span></span><span></span></div><span>Translating…</span>`;
  container.appendChild(el);
  container.scrollTop = container.scrollHeight;
  translatingMsg[panelId] = el;
}

function removeTranslatingIndicator(panelId) {
  if (translatingMsg[panelId]) {
    translatingMsg[panelId].remove();
    translatingMsg[panelId] = null;
  }
}

// ──────────────────────────────
// Send handlers
// ──────────────────────────────
function handleSend(speaker, inputEl) {
  const text = inputEl.value.trim();
  if (!text) return;
  if (!isConnected) {
    showToast('⚠️ Not connected to bridge server');
    return;
  }

  const sourceLang = getLang(speaker);
  const targetLang = getOtherLang(speaker);

  sendMessage({
    type: 'translate',
    speaker,
    text,
    sourceLang,
    targetLang
  });

  inputEl.value = '';
  inputEl.style.height = 'auto';
}

send1.addEventListener('click', () => handleSend('person1', input1));
send2.addEventListener('click', () => handleSend('person2', input2));

[input1, input2].forEach((el, i) => {
  const speaker = i === 0 ? 'person1' : 'person2';
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend(speaker, el);
    }
  });
  el.addEventListener('input', () => {
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 80) + 'px';
  });
});

// ──────────────────────────────
// Voice Input (Web Speech API)
// ──────────────────────────────
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

function setupMic(micBtn, inputEl, speaker, langSelect) {
  if (!SpeechRecognition) {
    micBtn.title = 'Voice input not supported in this browser';
    micBtn.style.opacity = '0.3';
    micBtn.style.cursor = 'not-allowed';
    return;
  }

  let recognition = null;
  let isRecording = false;

  micBtn.addEventListener('click', () => {
    if (isRecording) {
      recognition.stop();
      return;
    }

    const langKey = langSelect.value;
    const speechLang = SPEECH_LANG_CODES[langKey] || 'en-US';

    recognition = new SpeechRecognition();
    recognition.lang = speechLang;
    recognition.continuous = false;
    recognition.interimResults = true;

    recognition.onstart = () => {
      isRecording = true;
      micBtn.classList.add('recording');
      showToast(`🎙️ Listening… (${languages[langKey] || langKey})`);
    };

    recognition.onresult = (event) => {
      const transcript = Array.from(event.results).map(r => r[0].transcript).join('');
      inputEl.value = transcript;
      inputEl.style.height = 'auto';
      inputEl.style.height = Math.min(inputEl.scrollHeight, 80) + 'px';
    };

    recognition.onend = () => {
      isRecording = false;
      micBtn.classList.remove('recording');
      if (inputEl.value.trim()) {
        handleSend(speaker, inputEl);
      }
    };

    recognition.onerror = (e) => {
      isRecording = false;
      micBtn.classList.remove('recording');
      showToast('❌ Mic error: ' + e.error);
    };

    recognition.start();
  });
}

setupMic(mic1, input1, 'person1', langSelect1);
setupMic(mic2, input2, 'person2', langSelect2);

// ──────────────────────────────
// Call Timer
// ──────────────────────────────
function startCallTimer() {
  callSeconds = 0;
  stopCallTimer();
  callTimer = setInterval(() => {
    callSeconds++;
    const m = String(Math.floor(callSeconds / 60)).padStart(2, '0');
    const s = String(callSeconds % 60).padStart(2, '0');
    durationEl.textContent = `${m}:${s}`;
  }, 1000);
}

function stopCallTimer() {
  if (callTimer) { clearInterval(callTimer); callTimer = null; }
}

// ──────────────────────────────
// Status & Toast
// ──────────────────────────────
function setStatus(state, label) {
  statusEl.className = 'connection-status ' + state;
  statusLabel.textContent = label;
}

let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 3000);
}

// ──────────────────────────────
// Utils
// ──────────────────────────────
function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}

// ──────────────────────────────
// Boot
// ──────────────────────────────
setStatus('', 'Connecting…');
connect();
