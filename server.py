import asyncio
import json
import websockets
from websockets.server import WebSocketServerProtocol
from deep_translator import GoogleTranslator

# All supported Indian languages + English
# Format: key -> (Display Name, Google Translate language code)
LANGUAGES = {
    "english":    ("English",              "en"),
    "hindi":      ("Hindi (हिन्दी)",         "hi"),
    "kannada":    ("Kannada (ಕನ್ನಡ)",       "kn"),
    "tamil":      ("Tamil (தமிழ்)",          "ta"),
    "telugu":     ("Telugu (తెలుగు)",        "te"),
    "malayalam":  ("Malayalam (മലയാളം)",     "ml"),
    "marathi":    ("Marathi (मराठी)",        "mr"),
    "bengali":    ("Bengali (বাংলা)",        "bn"),
    "gujarati":   ("Gujarati (ગુજરાતી)",     "gu"),
    "punjabi":    ("Punjabi (ਪੰਜਾਬੀ)",       "pa"),
    "odia":       ("Odia (ଓଡ଼ିଆ)",           "or"),
    "assamese":   ("Assamese (অসমীয়া)",      "as"),
    "urdu":       ("Urdu (اردو)",            "ur"),
    "sanskrit":   ("Sanskrit (संस्कृत)",      "sa"),
    "nepali":     ("Nepali (नेपाली)",        "ne"),
    "sindhi":     ("Sindhi (سنڌي)",          "sd"),
}

def translate_text(text: str, source_lang: str, target_lang: str) -> str:
    """Translate text using free Google Translate (via deep-translator)."""
    src_code = LANGUAGES.get(source_lang, ("", "auto"))[1]
    tgt_code = LANGUAGES.get(target_lang, ("", "en"))[1]

    if src_code == tgt_code:
        return text  # same language, no translation needed

    translator = GoogleTranslator(source=src_code, target=tgt_code)
    return translator.translate(text)

async def handle_connection(websocket: WebSocketServerProtocol):
    print(f"New connection from {websocket.remote_address}")
    try:
        async for message in websocket:
            try:
                data = json.loads(message)
                msg_type = data.get("type", "translate")

                # Client requesting language list
                if msg_type == "get_languages":
                    lang_list = {k: v[0] for k, v in LANGUAGES.items()}
                    await websocket.send(json.dumps({
                        "type": "languages",
                        "languages": lang_list
                    }))
                    continue

                text        = data.get("text", "").strip()
                speaker     = data.get("speaker", "person1")
                source_lang = data.get("sourceLang", "english")
                target_lang = data.get("targetLang", "english")

                if not text:
                    continue

                print(f"[{speaker}] {source_lang} -> {target_lang}: {text}")

                await websocket.send(json.dumps({
                    "type": "translating",
                    "speaker": speaker,
                    "original": text
                }))

                # Run translation in a thread (deep-translator is sync/blocking)
                loop = asyncio.get_event_loop()
                translation = await loop.run_in_executor(
                    None, translate_text, text, source_lang, target_lang
                )

                print(f"[{speaker}] Result: {translation}")

                await websocket.send(json.dumps({
                    "type": "translation",
                    "speaker": speaker,
                    "original": text,
                    "translated": translation,
                    "sourceLang": source_lang,
                    "targetLang": target_lang
                }))

            except json.JSONDecodeError:
                await websocket.send(json.dumps({"type": "error", "message": "Invalid JSON"}))
            except Exception as e:
                print(f"Translation error: {e}")
                await websocket.send(json.dumps({"type": "error", "message": f"Translation failed: {str(e)}"}))

    except websockets.exceptions.ConnectionClosed:
        print(f"Connection closed: {websocket.remote_address}")

async def main():
    host = "localhost"
    port = 8765
    print(f"Basha Bridge server starting on ws://{host}:{port}")
    print(f"Supported languages: {len(LANGUAGES)}")
    print("Using FREE Google Translate (no API key needed)")
    print("Waiting for connections...\n")
    async with websockets.serve(handle_connection, host, port):
        await asyncio.Future()

if __name__ == "__main__":
    asyncio.run(main())
