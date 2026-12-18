import { useRef } from "react";
import { Link } from "react-router-dom";
import { categoryStyle, formatDate, relativeTime } from "../lib/format.js";

export default function SessionCard({ session }) {
  const ref = useRef(null);
  const { hue, icon } = categoryStyle(session.category);
  const full = session.spotsLeft === 0;
  const fill = session.capacity ? ((session.capacity - session.spotsLeft) / session.capacity) * 100 : 0;

  // 3D tilt that follows the pointer
  const onMove = (e) => {
    const el = ref.current;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--rx", `${(0.5 - y) * 10}deg`);
    el.style.setProperty("--ry", `${(x - 0.5) * 12}deg`);
    el.style.setProperty("--mx", `${x * 100}%`);
    el.style.setProperty("--my", `${y * 100}%`);
  };
  const onLeave = () => {
    ref.current.style.setProperty("--rx", "0deg");
    ref.current.style.setProperty("--ry", "0deg");
  };

  return (
    <Link
      to={`/sessions/${session.id}`}
      ref={ref}
      className="card session-card"
      style={{ "--hue": hue }}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
    >
      <div className="card-glare" aria-hidden="true" />
      <div className="card-top">
        <span className="chip" style={{ "--chip": hue }}>
          <span aria-hidden="true">{icon}</span> {session.category}
        </span>
        <span className={`mode mode-${session.mode}`}>{session.mode === "online" ? "● Online" : "◆ In person"}</span>
      </div>
      <h3>{session.title}</h3>
      <p className="card-desc">{session.description}</p>
      <div className="card-meta">
        <div>
          <div className="meta-strong">{formatDate(session.datetime)}</div>
          <div className="muted small">{relativeTime(session.datetime)} · {session.durationMinutes} min</div>
        </div>
        {session.host && <div className="muted small host">by {session.host.name}</div>}
      </div>
      <div className="capacity">
        <div className="capacity-bar">
          <span style={{ width: `${fill}%` }} />
        </div>
        <span className={`small ${full ? "text-warn" : "muted"}`}>
          {full ? "Full" : `${session.spotsLeft} of ${session.capacity} spots left`}
        </span>
      </div>
    </Link>
  );
}
