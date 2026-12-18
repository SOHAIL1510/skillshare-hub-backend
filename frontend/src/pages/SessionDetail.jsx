import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { sessionsApi } from "../lib/api.js";
import { useAuth } from "../lib/auth.jsx";
import { categoryStyle, formatDate, initials, relativeTime } from "../lib/format.js";
import { useToast } from "../components/Toast.jsx";

export default function SessionDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    sessionsApi.get(id).then(setSession).catch((e) => setError(e.message));
  }, [id]);

  if (error)
    return (
      <div className="page center">
        <div className="card empty">
          <h2>{error}</h2>
          <Link to="/explore" className="btn btn-primary">Back to explore</Link>
        </div>
      </div>
    );
  if (!session) return <div className="page center"><div className="spinner" /></div>;

  const { hue, icon } = categoryStyle(session.category);
  const isHost = user && session.host?.id === user.id;
  const isAttending = user && session.attendees.some((a) => a.id === user.id);
  const isPast = new Date(session.datetime) < new Date();
  const full = session.spotsLeft === 0;

  const act = async (fn, msg) => {
    if (!user) return navigate("/login", { state: { from: `/sessions/${id}` } });
    setBusy(true);
    try {
      const updated = await fn(id);
      if (updated) setSession(updated);
      toast(msg, "success");
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };

  const onDelete = async () => {
    setBusy(true);
    try {
      await sessionsApi.remove(id);
      toast("Session deleted", "success");
      navigate("/dashboard");
    } catch (e) {
      toast(e.message, "error");
      setBusy(false);
    }
  };

  return (
    <div className="page narrow">
      <Link to="/explore" className="link-arrow back">← All sessions</Link>
      <article className="card detail" style={{ "--hue": hue }}>
        <div className="detail-banner">
          <span className="detail-icon" aria-hidden="true">{icon}</span>
        </div>
        <div className="card-top">
          <span className="chip" style={{ "--chip": hue }}>{session.category}</span>
          <span className={`mode mode-${session.mode}`}>{session.mode === "online" ? "● Online" : "◆ In person"}</span>
          {isPast && <span className="chip muted-chip">Past</span>}
        </div>
        <h1>{session.title}</h1>

        <div className="detail-facts">
          <div><span className="muted small">When</span><strong>{formatDate(session.datetime)}</strong><span className="muted small">{relativeTime(session.datetime)}</span></div>
          <div><span className="muted small">Duration</span><strong>{session.durationMinutes} min</strong></div>
          <div><span className="muted small">Spots</span><strong>{session.spotsLeft} / {session.capacity} left</strong></div>
          {session.location ? (
            <div><span className="muted small">{session.mode === "online" ? "Link" : "Where"}</span><strong className="break">{session.location}</strong></div>
          ) : session.hasLocation ? (
            <div><span className="muted small">{session.mode === "online" ? "Link" : "Where"}</span><strong>🔒 Shared after you join</strong></div>
          ) : null}
        </div>

        <p className="detail-desc">{session.description}</p>

        <div className="host-row">
          <span className="avatar lg">{initials(session.host?.name)}</span>
          <div>
            <div className="muted small">Hosted by</div>
            <strong>{session.host?.name || "Unknown"}</strong>
            {session.host?.bio && <div className="muted small">{session.host.bio}</div>}
          </div>
        </div>

        {session.attendees.length > 0 && (
          <div className="attendees">
            <div className="muted small">{session.attendees.length} attending</div>
            <div className="avatar-stack">
              {session.attendees.slice(0, 12).map((a) => (
                <span key={a.id} className="avatar" title={a.name}>{initials(a.name)}</span>
              ))}
              {session.attendees.length > 12 && <span className="avatar">+{session.attendees.length - 12}</span>}
            </div>
          </div>
        )}

        <div className="detail-actions">
          {isHost ? (
            <>
              <Link to={`/sessions/${id}/edit`} className="btn btn-ghost">Edit</Link>
              {confirmDelete ? (
                <>
                  <span className="muted small">Delete for good?</span>
                  <button className="btn btn-danger" disabled={busy} onClick={onDelete}>Yes, delete</button>
                  <button className="btn btn-ghost" onClick={() => setConfirmDelete(false)}>Keep</button>
                </>
              ) : (
                <button className="btn btn-danger-ghost" onClick={() => setConfirmDelete(true)}>Delete</button>
              )}
            </>
          ) : isAttending ? (
            <button className="btn btn-ghost" disabled={busy || isPast} onClick={() => act(sessionsApi.leave, "You left the session")}>
              Leave session
            </button>
          ) : (
            <button
              className="btn btn-primary btn-lg"
              disabled={busy || isPast || full}
              onClick={() => act(sessionsApi.join, "You're in! See you there 🎉")}
            >
              {isPast ? "Session has ended" : full ? "Session is full" : user ? "Join session" : "Log in to join"}
            </button>
          )}
        </div>
      </article>
    </div>
  );
}
