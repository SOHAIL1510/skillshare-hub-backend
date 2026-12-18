import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { sessionsApi } from "../lib/api.js";
import { useAuth } from "../lib/auth.jsx";
import { CATEGORY_STYLE } from "../lib/format.js";
import Reveal from "../components/Reveal.jsx";
import SessionCard from "../components/SessionCard.jsx";
import SessionGridSkeleton from "../components/SessionGridSkeleton.jsx";

const STEPS = [
  { n: "01", title: "Share a skill", text: "Host a session on anything you know — code, guitar, sourdough, Spanish." },
  { n: "02", title: "Find your people", text: "Browse upcoming sessions, filter by category and join in one click." },
  { n: "03", title: "Learn together", text: "Meet online or in person, swap knowledge, then teach something back." },
];

function Counter({ to, label }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let raf;
    const start = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - start) / 1400);
      setN(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to]);
  return (
    <div className="stat">
      <div className="stat-num grad-text">{n}</div>
      <div className="muted small">{label}</div>
    </div>
  );
}

export default function Home() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const ctrl = new AbortController();
    sessionsApi
      .list({ upcoming: "true", limit: 6 }, ctrl.signal)
      .then(setData)
      .catch((e) => e.name !== "AbortError" && setError(e.message));
    return () => ctrl.abort();
  }, []);

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">
            <span className="pulse-dot" /> Peer-to-peer learning
          </span>
          <h1>
            Teach what you know.
            <br />
            <span className="grad-text">Learn what you love.</span>
          </h1>
          <p className="lead">
            SkillShare Hub connects curious people for live, hands-on sessions. Host a workshop, join a study
            circle, or pick up a new hobby from someone who already loves it.
          </p>
          <div className="hero-cta">
            <Link to="/explore" className="btn btn-primary btn-lg">Explore sessions →</Link>
            <Link to={user ? "/sessions/new" : "/register"} className="btn btn-ghost btn-lg">
              {user ? "Host a session" : "Create free account"}
            </Link>
          </div>
          <div className="stats">
            <Counter to={data?.total ?? 0} label="upcoming sessions" />
            <Counter to={Object.keys(CATEGORY_STYLE).length} label="skill categories" />
            <Counter to={100} label="% free to join" />
          </div>
        </div>
        <div className="scroll-hint" aria-hidden="true"><span /></div>
      </section>

      <section className="section">
        <Reveal className="section-head">
          <h2>Happening soon</h2>
          <Link to="/explore" className="link-arrow">View all →</Link>
        </Reveal>
        {error && <div className="alert">{error}</div>}
        {!data && !error && <SessionGridSkeleton count={3} />}
        {data && data.items.length === 0 && (
          <Reveal className="empty card">
            <h3>No upcoming sessions yet</h3>
            <p className="muted">Be the first to share something you know.</p>
            <Link to={user ? "/sessions/new" : "/register"} className="btn btn-primary">Host the first session</Link>
          </Reveal>
        )}
        {data && data.items.length > 0 && (
          <div className="grid">
            {data.items.map((s, i) => (
              <Reveal key={s.id} delay={i * 70}>
                <SessionCard session={s} />
              </Reveal>
            ))}
          </div>
        )}
      </section>

      <section className="section">
        <Reveal className="section-head"><h2>How it works</h2></Reveal>
        <div className="steps">
          {STEPS.map((s, i) => (
            <Reveal key={s.n} delay={i * 120} className="card step">
              <span className="step-n grad-text">{s.n}</span>
              <h3>{s.title}</h3>
              <p className="muted">{s.text}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="section">
        <Reveal className="section-head"><h2>Browse by category</h2></Reveal>
        <div className="cat-grid">
          {Object.entries(CATEGORY_STYLE).map(([name, { hue, icon }], i) => (
            <Reveal key={name} delay={i * 50}>
              <Link to={`/explore?category=${encodeURIComponent(name)}`} className="cat-tile" style={{ "--hue": hue }}>
                <span className="cat-icon" aria-hidden="true">{icon}</span>
                <span>{name}</span>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      <Reveal as="section" className="section cta-band card">
        <h2>Got a skill worth sharing?</h2>
        <p className="muted">It takes less than a minute to put a session on the map.</p>
        <Link to={user ? "/sessions/new" : "/register"} className="btn btn-primary btn-lg">Start hosting</Link>
      </Reveal>
    </>
  );
}
