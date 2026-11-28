import { useEffect, useState } from "react";
import "./HeaderBar.css";

function formatISTClock() {
  const istTime = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(new Date());

  return `${istTime} IST`;
}

export default function HeaderBar({
  stationName,
  view,
  onSwitchView,
  onOpenModal,
  apiBase,
}) {
  const [clockText, setClockText] = useState(formatISTClock);
  const [bgVisible, setBgVisible] = useState(true);

  useEffect(() => {
    const timer = setInterval(() => {
      setClockText(formatISTClock());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const primaryLogoSrc = `${(apiBase || "").replace(/\/$/, "")}/static/Indian_railways_18_star_logo.jpg`;

  return (
    <header className="rail-header">
      {bgVisible && (
        <div className="rail-bg-media" aria-hidden="true">
          <img
            src="/rain-bg.gif"
            alt=""
            onError={() => setBgVisible(false)}
          />
        </div>
      )}

      <div className="rail-brand">
        <img
          src={primaryLogoSrc}
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src =
              "https://upload.wikimedia.org/wikipedia/commons/2/29/Indian_Railways_logo.svg";
          }}
          alt="Indian Railways Logo"
          className="ir-logo"
        />

        <div>
          <h1>{stationName}</h1>
          <p className="portal-subtitle">Multilingual Passenger Portal</p>
        </div>
      </div>

      <nav className="rail-nav">
        <button
          type="button"
          className={`nav-btn ${view === "passenger" ? "active-nav" : ""}`}
          onClick={() => onSwitchView("passenger")}
        >
          <i className="fa-solid fa-bullhorn" /> Passenger View
        </button>

        <button
          type="button"
          className={`nav-btn ${view === "announcer" ? "active-nav" : ""}`}
          onClick={() => onSwitchView("announcer")}
        >
          <i className="fa-solid fa-tower-broadcast" /> Announcer Console
        </button>

        <button
          type="button"
          className="nav-btn"
          onClick={() => onOpenModal("timing")}
        >
          <i className="fa-solid fa-clock" /> Live Timing & Platforms
        </button>

        <button
          type="button"
          className="nav-btn"
          onClick={() => onOpenModal("train")}
        >
          <i className="fa-solid fa-train-subway" /> Train Details
        </button>

        <button
          type="button"
          className="nav-btn"
          onClick={() => onOpenModal("help")}
        >
          <i className="fa-solid fa-headset" /> Help
        </button>

        <div className="clock-badge">
          <i className="fa-solid fa-clock" /> {clockText}
        </div>

        <div className="live-badge">
          <span className="pulse-dot" /> LIVE
        </div>
      </nav>

      <div className="train-track" aria-hidden="true">
        <span className="running-train">🚂</span>
      </div>
    </header>
  );
}