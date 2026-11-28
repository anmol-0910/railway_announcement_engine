import { useEffect, useState } from "react";
import HeaderBar from "./components/HeaderBar";
import AnnouncementPanel from "./components/AnnouncementPanel";
import AnnouncerConsole from "./components/AnnouncerConsole";
import InfoModals from "./components/InfoModals";
import FooterBar from "./components/FooterBar";

const apiBase = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

export default function App() {
  const [view, setView] = useState("passenger");
  const [stationName, setStationName] = useState("Raipur Junction (R)");
  const [announcement, setAnnouncement] = useState("Welcome to Indian Railways.");
  const [schedule, setSchedule] = useState([]);
  const [activeModal, setActiveModal] = useState(null);

  const applyUpdate = (data) => {
    if (!data) return;
    if (data.station_name) setStationName(data.station_name);
    if (data.announcement) setAnnouncement(data.announcement);
    if (Array.isArray(data.schedule)) setSchedule(data.schedule);
  };

  useEffect(() => {
    fetch(`${apiBase}/get_state`)
      .then((res) => res.json())
      .then(applyUpdate)
      .catch((err) => console.error("Initial fetch error:", err));

    const eventSource = new EventSource(`${apiBase}/stream`);
    eventSource.onmessage = (event) => {
      try {
        applyUpdate(JSON.parse(event.data));
      } catch (err) {
        console.error("SSE parse error:", err);
      }
    };

    return () => eventSource.close();
  }, []);

  return (
    <div className="app-container">
      <HeaderBar
        stationName={stationName}
        view={view}
        onSwitchView={setView}
        onOpenModal={setActiveModal}
        apiBase={apiBase}
      />

      <main>
        {view === "passenger" ? (
          <AnnouncementPanel
            announcement={announcement}
            apiBase={apiBase}
          />
        ) : (
          <AnnouncerConsole
            stationName={stationName}
            announcement={announcement}
            schedule={schedule}
            onBroadcastSuccess={applyUpdate}
            apiBase={apiBase}
          />
        )}
      </main>

      <InfoModals
        activeModal={activeModal}
        onClose={() => setActiveModal(null)}
        stationName={stationName}
        schedule={schedule}
      />

      <FooterBar
        stationName={stationName}
        onSwitchView={setView}
        onOpenModal={setActiveModal}
      />
    </div>
  );
}