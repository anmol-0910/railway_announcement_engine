import "./FooterBar.css";

export default function FooterBar({
  stationName = "Raipur Junction (R)",
  onSwitchView,
  onOpenModal,
}) {
  const startYear = 2026;
  const currentYear = Math.max(startYear, new Date().getFullYear());
  const yearLabel =
    currentYear > startYear ? `${startYear}–${currentYear}` : `${startYear}`;

  return (
    <footer className="rail-footer">
      <div className="rail-footer-main">
        <div className="footer-brand-block">
          <p className="footer-copyright">
            © {yearLabel} Indian Railways Passenger Announcement System •
            Built by Anmol Tiwari
          </p>
          <p className="footer-meta">
            Station: <strong>{stationName}</strong> • Multilingual Audio &
            Live Display Portal
          </p>
        </div>

        <nav className="footer-links" aria-label="Footer navigation">
          <button
            type="button"
            className="footer-link-btn"
            onClick={() => onSwitchView && onSwitchView("passenger")}
          >
            Passenger View
          </button>
          <button
            type="button"
            className="footer-link-btn"
            onClick={() => onSwitchView && onSwitchView("announcer")}
          >
            Announcer Console
          </button>
          <button
            type="button"
            className="footer-link-btn"
            onClick={() => onOpenModal && onOpenModal("timing")}
          >
            Live Timing & Platforms
          </button>
          <button
            type="button"
            className="footer-link-btn"
            onClick={() => onOpenModal && onOpenModal("train")}
          >
            Train Details
          </button>
          <button
            type="button"
            className="footer-link-btn"
            onClick={() => onOpenModal && onOpenModal("help")}
          >
            Help & Support
          </button>
        </nav>
      </div>

      <div className="rail-footer-bottom">
        <span className="footer-disclaimer">
          Verify platform numbers and train timings on official station boards
          before boarding.
        </span>
        <span className="footer-status">
          <span className="footer-dot" /> SSE & Audio Stream Ready
        </span>
      </div>
    </footer>
  );
}