import { useEffect, useState } from "react";
import "./InfoModals.css";

function formatISTClock() {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");
  const seconds = String(now.getSeconds()).padStart(2, "0");
  return `${hours}:${minutes}:${seconds} IST`;
}

export default function InfoModals({ activeModal, onClose, stationName, schedule }) {
  const [query, setQuery] = useState("");
  const [matchedTrain, setMatchedTrain] = useState(null);
  const [clockText, setClockText] = useState(formatISTClock);

  useEffect(() => {
    if (!activeModal) return;
    setClockText(formatISTClock());
    const timer = setInterval(() => setClockText(formatISTClock()), 1000);
    return () => clearInterval(timer);
  }, [activeModal]);

  if (!activeModal) return null;

  const handleSearch = (e) => {
    e.preventDefault();
    const clean = query.trim().toLowerCase();
    const found = schedule.find(
      (t) =>
        String(t.train_no).toLowerCase() === clean ||
        String(t.train_name).toLowerCase().includes(clean)
    );
    if (found) {
      setMatchedTrain(found);
    } else {
      setMatchedTrain(null);
      alert("Train not found in today's active schedule.");
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>
            {activeModal === "timing" && (
              <>
                <i className="fa-solid fa-clock" /> Live Platform Arrival Schedule
              </>
            )}
            {activeModal === "train" && (
              <>
                <i className="fa-solid fa-train-subway" /> Train Running Status
              </>
            )}
            {activeModal === "help" && (
              <>
                <i className="fa-solid fa-headset" /> Rail Madad Helpline
              </>
            )}
          </h3>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close modal">
            &times;
          </button>
        </div>

        {activeModal === "timing" && (
          <div className="modal-body">
            <div className="modal-clock-box">
              <i className="fa-regular fa-clock" /> CURRENT TIME: <span>{clockText}</span>
            </div>
            <p className="modal-station">Station: {stationName}</p>
            <table className="schedule-table">
              <thead>
                <tr>
                  <th>Train No / Name</th>
                  <th>Platform</th>
                  <th>Exp. Time (24h)</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {schedule.map((item, idx) => (
                  <tr key={`${item.train_no}-${idx}`}>
                    <td>
                      <strong>{item.train_no}</strong> - {item.train_name}
                    </td>
                    <td>
                      <span className="pf-pill">{item.platform}</span>
                    </td>
                    <td>{item.exp_time}</td>
                    <td
                      className={
                        item.status.toLowerCase().includes("delay")
                          ? "status-delay"
                          : "status-ontime"
                      }
                    >
                      {item.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeModal === "train" && (
          <form className="modal-body" onSubmit={handleSearch}>
            <label htmlFor="train-lookup" className="lookup-label">
              Enter Train Number or Name:
            </label>
            <div className="search-row">
              <input
                id="train-lookup"
                type="text"
                placeholder="e.g. 20825, 12833"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <button type="submit" className="search-btn">
                <i className="fa-solid fa-magnifying-glass" /> Search
              </button>
            </div>

            {matchedTrain && (
              <div className="train-result">
                <h4>
                  {matchedTrain.train_no} - {matchedTrain.train_name}
                </h4>
                <p>Platform: {matchedTrain.platform}</p>
                <p>Expected Time: {matchedTrain.exp_time}</p>
                <p
                  className={
                    matchedTrain.status.toLowerCase().includes("delay")
                      ? "status-delay"
                      : "status-ontime"
                  }
                >
                  Status: {matchedTrain.status}
                </p>
              </div>
            )}
          </form>
        )}

        {activeModal === "help" && (
          <div className="modal-body helpline-list">
            <p>
              <i className="fa-solid fa-phone" /> <strong>Rail Madad Helpline:</strong> 139
            </p>
            <p>
              <i className="fa-solid fa-shield" /> <strong>Security / RPF:</strong> 182
            </p>
            <p>
              <i className="fa-solid fa-kit-medical" /> <strong>Medical Emergency:</strong> 139 (Opt 1)
            </p>
          </div>
        )}
      </div>
    </div>
  );
}