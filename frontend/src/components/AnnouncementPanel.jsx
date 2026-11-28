import { useRef, useState } from "react";
import "./AnnouncementPanel.css";

const LANGUAGES = [
  { code: "hi", label: "🇮🇳 Hindi (हिंदी)" },
  { code: "bn", label: "🇮🇳 Bengali (বাংলা)" },
  { code: "te", label: "🇮🇳 Telugu (తెలుగు)" },
  { code: "mr", label: "🇮🇳 Marathi (मराठी)" },
  { code: "ta", label: "🇮🇳 Tamil (தமிழ்)" },
  { code: "gu", label: "🇮🇳 Gujarati (ગુજરાતી)" },
  { code: "kn", label: "🇮🇳 Kannada (ಕನ್ನಡ)" },
  { code: "ml", label: "🇮🇳 Malayalam (മലയാളം)" },
  { code: "or", label: "🇮🇳 Odia (ଓଡ଼ିଆ)" },
  { code: "pa", label: "🇮🇳 Punjabi (ਪੰਜਾਬੀ)" },
  { code: "as", label: "🇮🇳 Assamese (অসমীয়া)" },
  { code: "ur", label: "🇮🇳 Urdu (اردو)" },
  { code: "bho", label: "🇮🇳 Bhojpuri (भोजपुरी)" },
  { code: "mai", label: "🇮🇳 Maithili (मैथिली)" },
  { code: "sa", label: "🇮🇳 Sanskrit (संस्कृतम्)" },
  { code: "kok", label: "🇮🇳 Konkani (कोंकणी)" },
  { code: "ne", label: "🇮🇳 Nepali (नेपाली)" },
  { code: "sd", label: "🇮🇳 Sindhi (سنڌي)" },
  { code: "en", label: "🇬🇧 English (Indian Accent)" },
];

const LANG_ALIASES = {
  hindi: "hi", "हिंदी": "hi",
  bengali: "bn", bangla: "bn", "বাংলা": "bn",
  telugu: "te", "తెలుగు": "te",
  marathi: "mr", "मराठी": "mr",
  tamil: "ta", "தமிழ்": "ta",
  gujarati: "gu", "ગુજરાતી": "gu",
  kannada: "kn", "ಕನ್ನಡ": "kn",
  malayalam: "ml", "മലയാളം": "ml",
  odia: "or", oriya: "or", "ଓଡ଼ିଆ": "or",
  punjabi: "pa", "ਪੰਜਾਬੀ": "pa",
  assamese: "as", "অসমীয়া": "as",
  urdu: "ur", "اردو": "ur",
  bhojpuri: "bho", "भोजपुरी": "bho",
  maithili: "mai", "मैथिली": "mai",
  sanskrit: "sa", "संस्कृतम्": "sa",
  konkani: "kok", "कोंकणी": "kok",
  nepali: "ne", "नेपाली": "ne",
  sindhi: "sd", "سنڌي": "sd",
  english: "en", angrezi: "en",
};

export default function AnnouncementPanel({ announcement, apiBase = "" }) {
  const [language, setLanguage] = useState("hi");
  const [listening, setListening] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [feedback, setFeedback] = useState("");
  const audioRef = useRef(null);

  const cleanApiBase = (apiBase || "").replace(/\/$/, "");

  const handleVoiceSelect = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setFeedback("Voice recognition is not supported in this browser. Use Chrome or Edge.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "en-IN";
    setFeedback("");
    setListening(true);

    recognition.onresult = (event) => {
      const spoken = event.results[0][0].transcript.toLowerCase().trim();
      let matchedCode = null;

      for (const [alias, code] of Object.entries(LANG_ALIASES)) {
        if (spoken.includes(alias)) {
          matchedCode = code;
          break;
        }
      }

      if (!matchedCode) {
        const optionMatch = LANGUAGES.find((item) =>
          item.label.toLowerCase().includes(spoken)
        );
        if (optionMatch) matchedCode = optionMatch.code;
      }

      if (matchedCode) {
        setLanguage(matchedCode);
        const chosen = LANGUAGES.find((item) => item.code === matchedCode);
        setFeedback(`Language changed via voice to ${chosen ? chosen.label : matchedCode}.`);
      } else {
        setFeedback(`Could not identify language from "${spoken}". Please try again.`);
      }
    };

    recognition.onend = () => setListening(false);
    recognition.onerror = () => {
      setListening(false);
      setFeedback("Microphone capture failed or permission was denied.");
    };

    recognition.start();
  };

  const handleTranslate = async () => {
    if (!announcement || announcement === "Waiting for broadcast...") {
      setFeedback("No active announcement available to translate.");
      return;
    }

    setFeedback("");
    setLoading(true);

    try {
      const res = await fetch(`${cleanApiBase}/translate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: announcement, language }),
      });

      const contentType = res.headers.get("content-type") || "";
      const data = contentType.includes("application/json") ? await res.json() : {};

      if (!res.ok) {
        setFeedback(data.error || data.message || `Translation failed (HTTP ${res.status}).`);
        return;
      }

      const resolvedAudioUrl =
        data.audio_url && data.audio_url.startsWith("/") && cleanApiBase
          ? `${cleanApiBase}${data.audio_url}`
          : data.audio_url;

      const normalizedResult = {
        ...data,
        audio_url: resolvedAudioUrl,
      };

      setResult(normalizedResult);

      if (resolvedAudioUrl && audioRef.current) {
        audioRef.current.src = resolvedAudioUrl;
        audioRef.current.play().catch(() => {});
      }
    } catch {
      setFeedback("Error translating announcement. Check that the Flask server is running.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="rail-card">
      <div className="announcement-box">
        <div className="announcement-label">
          <i className="fa-solid fa-bullhorn" /> LIVE BROADCAST UPDATE
        </div>
        <div className="announcement-text">{announcement}</div>
      </div>

      <div className="lang-field">
        <label htmlFor="language-select">
          <i className="fa-solid fa-language" /> Select Preferred Language:
        </label>
        <select
          id="language-select"
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
        >
          {LANGUAGES.map((lang) => (
            <option key={lang.code} value={lang.code}>
              {lang.label}
            </option>
          ))}
        </select>
      </div>

      <div className="action-stack">
        <button
          type="button"
          className={`action-btn voice-btn ${listening ? "voice-active" : ""}`}
          onClick={handleVoiceSelect}
        >
          <i className={listening ? "fa-solid fa-spinner fa-spin" : "fa-solid fa-microphone"} />
          <span>
            {listening
              ? "Listening... Speak language (e.g. Hindi, Tamil, Bengali, Odia)"
              : "Change Language via Voice Command"}
          </span>
        </button>

        <button
          type="button"
          className="action-btn primary-btn"
          onClick={handleTranslate}
          disabled={loading}
        >
          <i className={loading ? "fa-solid fa-spinner fa-spin" : "fa-solid fa-volume-high"} />
          <span>{loading ? "Translating & Generating Audio..." : "Translate & Listen Audio"}</span>
        </button>
      </div>

      {feedback && (
        <p className="panel-feedback">
          <i className="fa-solid fa-circle-info" /> {feedback}
        </p>
      )}

      {result && (
        <div className="translated-card">
          <div className="translated-label">
            <i className="fa-solid fa-circle-check" /> TRANSLATED ANNOUNCEMENT
          </div>
          <div className="translated-text">{result.translated_text}</div>
          {result.audio_url && (
            <audio ref={audioRef} controls className="audio-player" />
          )}
        </div>
      )}
    </section>
  );
}