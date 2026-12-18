import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { sessionsApi } from "../lib/api.js";
import { useAuth } from "../lib/auth.jsx";
import SessionCard from "../components/SessionCard.jsx";
import SessionGridSkeleton from "../components/SessionGridSkeleton.jsx";
import Reveal from "../components/Reveal.jsx";

export default function Dashboard() {
  const { user } = useAuth();
  const [tab, setTab] = useState("hosting");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const ctrl = new AbortController();
    setData(null);
    setError("");
    const params = tab === "hosting" ? { host: user.id } : { attendee: user.id };
    sessionsApi
      .list({ ...params, limit: 50 }, ctrl.signal)
      .then(setData)
      .catch((e) => e.name !== "AbortError" && setError(e.message));
    return () => ctrl.abort();
  }, [tab, user.id]);

  return (
    <div className="page">
      <Reveal className="page-head">
        <h1>Hi, {user.name.split(" ")[0]} 👋</h1>
        <p className="muted">Everything you're hosting and attending, in one place.</p>
      </Reveal>
      <div className="segmented tabs">
        <button className={tab === "hosting" ? "active" : ""} onClick={() => setTab("hosting")}>Hosting</button>
        <button className={tab === "attending" ? "active" : ""} onClick={() => setTab("attending")}>Attending</button>
      </div>
      {error && <div className="alert">{error}</div>}
      {!data && !error && <SessionGridSkeleton count={3} />}
      {data && data.items.length === 0 && (
        <div className="empty card">
          <h3>{tab === "hosting" ? "You're not hosting anything yet" : "You haven't joined any sessions"}</h3>
          <Link to={tab === "hosting" ? "/sessions/new" : "/explore"} className="btn btn-primary">
            {tab === "hosting" ? "Host a session" : "Explore sessions"}
          </Link>
        </div>
      )}
      {data && data.items.length > 0 && (
        <div className="grid">
          {data.items.map((s, i) => (
            <Reveal key={s.id} delay={(i % 3) * 70}>
              <SessionCard session={s} />
            </Reveal>
          ))}
        </div>
      )}
    </div>
  );
}
