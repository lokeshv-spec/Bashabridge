# 🌉 Basha Bridge — ಭಾಷಾ ಸೇತುವೆ

> **FREE real-time AI translation for live calls — supports 16 Indian languages + English**

Basha Bridge lets two people talk in **different languages** (e.g., Kannada ↔ English, Hindi ↔ Tamil, etc.) and instantly translates each message — completely **FREE**, no API key required.

---

## ✨ Features

- 🌍 **16 languages** — English, Hindi, Kannada, Tamil, Telugu, Malayalam, Marathi, Bengali, Gujarati, Punjabi, Odia, Assamese, Urdu, Sanskrit, Nepali, Sindhi
- 🆓 **100% FREE** — uses Google Translate under the hood (via `deep-translator`), **no API key, no signup, no billing**
- 🗣️ **Voice input** — speak naturally using your microphone (Web Speech API)
- 💬 **Dual-panel live call UI** with language dropdowns for each person
- ⚡ **WebSocket** — instant, persistent connection

---

## 🗂️ Project Structure

```
basha-bridge/
├── frontend/
│   ├── index.html      # Two-panel call UI with language selectors
│   ├── style.css
│   └── app.js
├── backend/
│   ├── server.py       # WebSocket server + free translation
│   └── requirements.txt
└── README.md
```

---

## 🚀 Getting Started (No API Key Needed!)

### Prerequisites
- Python 3.9+
- Internet connection (Google Translate is called over the web, but it's free)
- Chrome or Edge browser (for voice input)

---

### 1. Install backend dependencies

```bash
cd basha-bridge/backend
pip install -r requirements.txt
```

This installs:
- `websockets` — for real-time communication
- `deep-translator` — free Google Translate wrapper (no key needed)

---

### 2. Start the backend server

```bash
python server.py
```

You'll see:
```
Basha Bridge server starting on ws://localhost:8765
Supported languages: 16
Using FREE Google Translate (no API key needed)
Waiting for connections...
```

---

### 3. Open the frontend

For full functionality (including microphone), serve it locally:

```bash
cd basha-bridge/frontend
python -m http.server 3000
```

Open **http://localhost:3000** in Chrome or Edge.

> Double-clicking `index.html` also works for typing, but voice input requires `http://`.

---

## 🎮 How to Use

1. **Person 1** selects their language from the dropdown (e.g., Kannada)
2. **Person 2** selects their language (e.g., English)
3. Either person types or clicks 🎙️ to speak
4. The message is sent to the backend → translated → shown to the other person in their language
5. Both sides see the original + translated text with timestamps

```
┌─────────────────┐     🌉 AI Bridge     ┌─────────────────┐
│   Person 1       │  ← translates →  │    Person 2     │
│ [Kannada ▾]      │                   │  [English ▾]     │
└─────────────────┘                   └─────────────────┘
```

### 🌐 Change Languages Anytime
Just pick a different language from either dropdown — works for **any combination** (e.g., Tamil ↔ Hindi, Bengali ↔ Telugu, etc.)

### 🎙️ Voice Input
- Click the microphone — it turns red while listening
- Speech is recognized in the selected language
- Message auto-sends when you stop speaking

---

## 🔧 Configuration

| Setting | Where | Default |
|---------|-------|---------|
| WebSocket port | `backend/server.py` → `port = 8765` | `8765` |
| WS URL (frontend) | `frontend/app.js` → `WS_URL` | `ws://localhost:8765` |
| Add more languages | `backend/server.py` → `LANGUAGES` dict | 16 languages |

---

## 🛠️ Troubleshooting

| Problem | Solution |
|---------|----------|
| "Disconnected" badge | Make sure `python server.py` is running |
| Dropdowns say "Loading…" forever | Backend not connected — check terminal for errors |
| Translation error | Check internet connection (Google Translate needs internet) |
| `ModuleNotFoundError: deep_translator` | Run `pip install -r requirements.txt` again |
| Mic not working | Use `python -m http.server 3000`, not `file://` |
| `TooManyRequests` error | Google Translate free tier rate-limits heavy use — wait a few seconds and retry |

---

## 📦 Dependencies

### Backend
| Package | Purpose |
|---------|---------|
| `websockets` | Real-time WebSocket server |
| `deep-translator` | Free translation (Google Translate wrapper) |

### Frontend
- Vanilla JS + HTML/CSS — no build step
- Google Fonts (Syne, Noto Sans family for Indian scripts)
- Web Speech API (built into Chrome/Edge)

---

## 🌍 Supported Languages

| Language | Script |
|----------|--------|
| English | Latin |
| Hindi | हिन्दी |
| Kannada | ಕನ್ನಡ |
| Tamil | தமிழ் |
| Telugu | తెలుగు |
| Malayalam | മലയാളം |
| Marathi | मराठी |
| Bengali | বাংলা |
| Gujarati | ગુજરાતી |
| Punjabi | ਪੰਜਾਬੀ |
| Odia | ଓଡ଼ିଆ |
| Assamese | অসমীয়া |
| Urdu | اردو |
| Sanskrit | संस्कृत |
| Nepali | नेपाली |
| Sindhi | سنڌي |

Want more? Add any language code from [Google Translate's supported list](https://cloud.google.com/translate/docs/languages) to the `LANGUAGES` dict in `server.py`.

---

## 🔮 Future Ideas

- 🔊 Text-to-speech for translated messages
- 📱 Mobile-responsive layout
- 📝 Export conversation transcript
- 🔐 Multi-user call rooms

---

## 📄 License

MIT — free to use, modify, and share.

---

> Made with ❤️ for bridging language barriers
