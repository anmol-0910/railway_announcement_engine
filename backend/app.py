import json
import os
import queue
import time
from flask import Flask, Response, jsonify, request
from flask_cors import CORS
from deep_translator import GoogleTranslator, MyMemoryTranslator
from gtts import gTTS

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
STATIC_DIR = os.path.join(BASE_DIR, "static")
AUDIO_DIR = os.path.join(STATIC_DIR, "audio")
os.makedirs(AUDIO_DIR, exist_ok=True)

app = Flask(__name__, static_folder=STATIC_DIR, static_url_path="/static")
CORS(app, supports_credentials=True)

# Map target language codes to GoogleTranslator target codes
TRANSLATOR_LANG_MAP = {
    "hi": "hi",
    "bn": "bn",
    "te": "te",
    "mr": "mr",
    "ta": "ta",
    "gu": "gu",
    "kn": "kn",
    "ml": "ml",
    "or": "or",
    "pa": "pa",
    "as": "as",
    "ur": "ur",
    "bho": "bho",
    "mai": "mai",
    "sa": "sa",
    "kok": "gom",
    "ne": "ne",
    "sd": "sd",
    "en": "en",
}

# Fallback locale codes for MyMemoryTranslator when GoogleTranslator rate-limits
MYMEMORY_LANG_MAP = {
    "hi": "hi-IN",
    "bn": "bn-IN",
    "te": "te-IN",
    "mr": "mr-IN",
    "ta": "ta-IN",
    "gu": "gu-IN",
    "kn": "kn-IN",
    "ml": "ml-IN",
    "or": "or-IN",
    "pa": "pa-IN",
    "as": "as-IN",
    "ur": "ur-PK",
    "ne": "ne-NP",
    "en": "en-IN",
}

# Map language codes to gTTS voice codes (closest regional/script fallback where gTTS lacks a code)
GTTS_VOICE_MAP = {
    "hi": "hi",
    "bn": "bn",
    "te": "te",
    "mr": "mr",
    "ta": "ta",
    "gu": "gu",
    "kn": "kn",
    "ml": "ml",
    "or": "hi",
    "pa": "pa",
    "as": "bn",
    "ur": "ur",
    "bho": "hi",
    "mai": "hi",
    "sa": "hi",
    "kok": "hi",
    "ne": "ne",
    "sd": "ur",
    "en": "en",
}

# In-memory translation cache: {(text, target_lang): translated_text}
translation_cache = {}

current_state = {
    "station_name": "Raipur Junction (R)",
    "announcement": "Welcome to Indian Railways. Train 20846 BKN BSP SF Express is arriving shortly on Platform 2.",
    "schedule": [
        {
            "train_no": "20846",
            "train_name": "BKN BSP SF EXP",
            "platform": "2",
            "arrival": "20:35",
            "departure": "20:45",
            "status": "On Time",
        }
    ],
}

subscribers = []


def broadcast_state():
    payload = json.dumps(current_state, ensure_ascii=False)
    for q in list(subscribers):
        try:
            q.put_nowait(payload)
        except Exception:
            pass


def cleanup_old_audio(max_age_seconds: int = 3600):
    if not os.path.isdir(AUDIO_DIR):
        return
    now = time.time()
    for name in os.listdir(AUDIO_DIR):
        path = os.path.join(AUDIO_DIR, name)
        if os.path.isfile(path) and (now - os.path.getmtime(path)) > max_age_seconds:
            try:
                os.remove(path)
            except OSError:
                pass


def translate_with_resilience(text: str, target_lang: str, raw_lang: str) -> str:
    if target_lang == "en":
        return text

    cache_key = (text, target_lang)
    if cache_key in translation_cache:
        return translation_cache[cache_key]

    last_exc = None

    # 1. Try GoogleTranslator with short retry/backoff
    for attempt in range(2):
        try:
            translated = GoogleTranslator(source="auto", target=target_lang).translate(text)
            if translated:
                translation_cache[cache_key] = translated
                return translated
        except Exception as exc:
            last_exc = exc
            time.sleep(0.8 * (attempt + 1))

    # 2. Fallback to MyMemoryTranslator if Google rate-limits
    mm_target = MYMEMORY_LANG_MAP.get(raw_lang)
    if mm_target and mm_target != "en-IN":
        try:
            translated = MyMemoryTranslator(source="en-IN", target=mm_target).translate(text)
            if translated:
                translation_cache[cache_key] = translated
                return translated
        except Exception as exc:
            last_exc = exc

    raise last_exc or RuntimeError("Translation service temporarily rate-limited.")


@app.route("/", methods=["GET"])
def health_check():
    return jsonify({"status": "ok", "service": "Railway Announcement Backend"})


@app.route("/get_state", methods=["GET"])
def get_state():
    return jsonify(current_state)


@app.route("/stream", methods=["GET"])
def stream_state():
    client_queue = queue.Queue()
    subscribers.append(client_queue)

    def event_stream():
        try:
            initial = json.dumps(current_state, ensure_ascii=False)
            yield f"data: {initial}\n\n"
            while True:
                msg = client_queue.get()
                yield f"data: {msg}\n\n"
        except GeneratorExit:
            pass
        finally:
            if client_queue in subscribers:
                subscribers.remove(client_queue)

    return Response(event_stream(), mimetype="text/event-stream")


@app.route("/api/broadcast", methods=["POST"])
def update_broadcast():
    data = request.get_json(silent=True) or {}
    if data.get("station_name"):
        current_state["station_name"] = str(data["station_name"]).strip()
    if data.get("announcement"):
        current_state["announcement"] = str(data["announcement"]).strip()
    if isinstance(data.get("schedule"), list):
        current_state["schedule"] = data["schedule"]
    broadcast_state()
    return jsonify(current_state)


@app.route("/translate", methods=["POST"])
def translate_announcement():
    data = request.get_json(silent=True) or {}
    text = (data.get("text") or "").strip()
    raw_lang = (data.get("language") or data.get("lang") or "hi").strip().lower()

    if not text:
        return jsonify({"error": "No announcement text provided."}), 400

    target_lang = TRANSLATOR_LANG_MAP.get(raw_lang, raw_lang)
    voice_lang = GTTS_VOICE_MAP.get(raw_lang, target_lang)

    try:
        translated_text = translate_with_resilience(text, target_lang, raw_lang)
    except Exception as exc:
        return (
            jsonify(
                {
                    "error": f"Translation service is rate-limited right now. Wait a few seconds and try again. ({exc})"
                }
            ),
            429,
        )

    audio_url = None
    try:
        os.makedirs(AUDIO_DIR, exist_ok=True)
        cleanup_old_audio()
        filename = f"announcement_{raw_lang}_{int(time.time() * 1000)}.mp3"
        filepath = os.path.join(AUDIO_DIR, filename)

        tts_kwargs = {"text": translated_text, "lang": voice_lang}
        if voice_lang == "en":
            tts_kwargs["tld"] = "co.in"

        tts = gTTS(**tts_kwargs)
        tts.save(filepath)
        audio_url = f"/static/audio/{filename}"
    except Exception as exc:
        app.logger.warning("TTS generation failed: %s", exc)

    return jsonify(
        {
            "translated_text": translated_text,
            "language": raw_lang,
            "audio_url": audio_url,
        }
    )


if __name__ == "__main__":
    os.makedirs(AUDIO_DIR, exist_ok=True)
    app.run(host="127.0.0.1", port=5000, debug=True, threaded=True)