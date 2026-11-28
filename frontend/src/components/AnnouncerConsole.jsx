import { useEffect, useState } from "react";
import "./AnnouncerConsole.css";

export default function AnnouncerConsole({
  apiBase,
  stationName,
  announcement,
  schedule,
  onBroadcastSuccess,
}) {
  const [authenticated, setAuthenticated] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [stationInput, setStationInput] = useState(stationName);
  const [announcementInput, setAnnouncementInput] = useState(announcement);
  const [rows, setRows] = useState(schedule);
  const [statusMsg, setStatusMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setStationInput(stationName);
  }, [stationName]);

  useEffect(() => {
    setAnnouncementInput(announcement);
  }, [announcement]);

  useEffect(() => {
    setRows(schedule);
  }, [schedule]);

  useEffect(() => {
    fetch(`${apiBase}/api/session`, { credentials: "include" })
      .then((res) => res.json())
      .then((data) => {
        if (data.logged_in) setAuthenticated(true);
      })
      .catch(() => {});
  }, [apiBase]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setStatusMsg("");
    setSubmitting(true);
  const apiBase = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

try {
  const res = await fetch(`${apiBase}/api/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ username, password }),
  });

  const contentType = res.headers.get("content-type") || "";
  const data = contentType.includes("application/json") ? await res.json() : {};

  if (res.ok && data.status === "success") {
    setAuthenticated(true);
    setPassword("");
    setStatusMsg("");
  } else {
    setStatusMsg(data.message || `Login failed (HTTP ${res.status})`);
  }
} catch (err) {
  setStatusMsg("Unable to reach authentication server");
}
finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await fetch(`${apiBase}/api/logout`, {
      method: "POST",
      credentials: "include",
    });
    setAuthenticated(false);
    setStatusMsg("");
  };

  const handleRowChange = (index, field, value) => {
    setRows((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
  };

  const addRow = () => {
    setRows((prev) => [
      ...prev,
      {
        train_no: "",
        train_name: "",
        platform: "Platform 1",
        exp_time: "22:30",
        status: "On Time",
      },
    ]);
  };

  const removeRow = (index) => {
    setRows((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleBroadcast = async (e) => {
    e.preventDefault();
    setStatusMsg("");
    setSubmitting(true);

    try {
      const res = await fetch(`${apiBase}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          station_name: stationInput,
          announcement: announcementInput,
          schedule: rows,
        }),
      });
      const data = await res.json();

      if (res.ok && data.status === "success") {
        setStatusMsg(data.message || "Broadcast sent successfully!");
        onBroadcastSuccess?.({
          station_name: stationInput,
          announcement: announcementInput,
          schedule: rows,
        });
      } else {
        setStatusMsg(data.message || "Failed to send broadcast.");
      }
    } catch {
      setStatusMsg("Error sending broadcast to Flask backend.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!authenticated) {
    return (
      <section className="rail-card console-card">
        <div className="console-heading-row">
          <i className="fa-solid fa-shield-halved console-icon" />
          <div>
            <h2>Announcer Console Login</h2>
            <p className="console-sub">
              Authenticate to update station broadcasts and platform timings.
            </p>
          </div>
        </div>

        <form onSubmit={handleLogin} className="console-form">
          <label className="field-label" htmlFor="announcer-user">
            <i className="fa-solid fa-user" /> Username
          </label>
          <input
            id="announcer-user"
            type="text"
            className="console-input"
            placeholder="Enter announcer username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />

          <label className="field-label" htmlFor="announcer-pass">
            <i className="fa-solid fa-lock" /> Password
          </label>
          <input
            id="announcer-pass"
            type="password"
            className="console-input"
            placeholder="Enter password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <button type="submit" className="action-btn primary-btn" disabled={submitting}>
            <i className="fa-solid fa-right-to-bracket" />
            <span>{submitting ? "Signing In..." : "Sign In to Console"}</span>
          </button>

          {statusMsg && (
            <p className="console-status error-status">
              <i className="fa-solid fa-triangle-exclamation" /> {statusMsg}
            </p>
          )}
        </form>
      </section>
    );
  }

  return (
    <section className="rail-card console-card">
      <div className="console-top">
        <div className="console-heading-row">
          <i className="fa-solid fa-tower-broadcast console-icon" />
          <div>
            <h2>Live Station Broadcast Console</h2>
            <p className="console-sub">
              Changes push over Server-Sent Events (SSE) to active passenger screens.
            </p>
          </div>
        </div>

        <button type="button" className="logout-btn" onClick={handleLogout}>
          <i className="fa-solid fa-right-from-bracket" /> Logout
        </button>
      </div>

      <form onSubmit={handleBroadcast} className="console-form">
        <label className="field-label" htmlFor="station-input">
          <i className="fa-solid fa-location-dot" /> Station Name
        </label>
        <input
          id="station-input"
          type="text"
          className="console-input"
          value={stationInput}
          onChange={(e) => setStationInput(e.target.value)}
          required
        />

        <label className="field-label" htmlFor="announcement-input">
          <i className="fa-solid fa-bullhorn" /> Announcement Text
        </label>
        <textarea
          id="announcement-input"
          rows="3"
          className="console-textarea"
          value={announcementInput}
          onChange={(e) => setAnnouncementInput(e.target.value)}
          required
        />

        <div className="schedule-editor-header">
          <span className="field-label">
            <i className="fa-solid fa-table-list" /> Live Platform Schedule
          </span>
          <button type="button" className="add-row-btn" onClick={addRow}>
            <i className="fa-solid fa-plus" /> Add Train
          </button>
        </div>

        <div className="rows-list">
          {rows.map((row, i) => (
            <div key={i} className="schedule-edit-row">
              <input
                type="text"
                className="console-input"
                placeholder="Train No"
                value={row.train_no}
                onChange={(e) => handleRowChange(i, "train_no", e.target.value)}
              />
              <input
                type="text"
                className="console-input"
                placeholder="Train Name"
                value={row.train_name}
                onChange={(e) => handleRowChange(i, "train_name", e.target.value)}
              />
              <input
                type="text"
                className="console-input"
                placeholder="Platform"
                value={row.platform}
                onChange={(e) => handleRowChange(i, "platform", e.target.value)}
              />
              <input
                type="text"
                className="console-input"
                placeholder="Exp. Time"
                value={row.exp_time}
                onChange={(e) => handleRowChange(i, "exp_time", e.target.value)}
              />
              <input
                type="text"
                className="console-input"
                placeholder="Status"
                value={row.status}
                onChange={(e) => handleRowChange(i, "status", e.target.value)}
              />
              <button
                type="button"
                className="remove-row-btn"
                onClick={() => removeRow(i)}
                aria-label={`Remove train row ${i + 1}`}
              >
                <i className="fa-solid fa-trash" />
              </button>
            </div>
          ))}
        </div>

        <button type="submit" className="action-btn primary-btn" disabled={submitting}>
          <i className="fa-solid fa-paper-plane" />
          <span>{submitting ? "Sending Broadcast..." : "Broadcast Update"}</span>
        </button>

        {statusMsg && (
          <p className="console-status success-status">
            <i className="fa-solid fa-circle-check" /> {statusMsg}
          </p>
        )}
      </form>
    </section>
  );
}