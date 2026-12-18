import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { sessionsApi } from "../lib/api.js";
import { useAuth } from "../lib/auth.jsx";
import { CATEGORY_STYLE, toLocalInput } from "../lib/format.js";
import { useToast } from "../components/Toast.jsx";

const defaultDate = () => {
  const d = new Date(Date.now() + 2 * 86400e3);
  d.setMinutes(0, 0, 0);
  d.setHours(18);
  return toLocalInput(d);
};

export default function SessionForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState({
    title: "",
    category: "Programming",
    description: "",
    datetime: defaultDate(),
    durationMinutes: 60,
    mode: "online",
    location: "",
    capacity: 20,
  });
  const [loading, setLoading] = useState(editing);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!editing) return;
    sessionsApi
      .get(id)
      .then((s) => {
        if (s.host?.id !== user.id) {
          toast("Only the host can edit this session", "error");
          navigate(`/sessions/${id}`, { replace: true });
          return;
        }
        setForm({
          title: s.title,
          category: s.category,
          description: s.description,
          datetime: toLocalInput(s.datetime),
          durationMinutes: s.durationMinutes,
          mode: s.mode,
          location: s.location || "",
          capacity: s.capacity,
        });
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [editing, id, user.id, navigate, toast]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setErrors({});
    const body = {
      ...form,
      datetime: new Date(form.datetime).toISOString(),
      durationMinutes: Number(form.durationMinutes),
      capacity: Number(form.capacity),
    };
    try {
      const saved = editing ? await sessionsApi.update(id, body) : await sessionsApi.create(body);
      toast(editing ? "Session updated" : "Session published 🎉", "success");
      navigate(`/sessions/${saved.id}`);
    } catch (err) {
      setError(err.message);
      if (err.details) setErrors(err.details);
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <div className="page center"><div className="spinner" /></div>;

  const Err = ({ k }) => (errors[k] ? <small className="field-error">{errors[k]}</small> : null);

  return (
    <div className="page narrow">
      <div className="page-head">
        <h1>{editing ? "Edit session" : "Host a session"}</h1>
        <p className="muted">Share what you know — people are waiting to learn it.</p>
      </div>
      <form className="card form" onSubmit={onSubmit}>
        {error && <div className="alert">{error}</div>}
        <label className="field">
          <span>Title</span>
          <input value={form.title} onChange={set("title")} required maxLength={100} placeholder="e.g. Intro to watercolor landscapes" />
          <Err k="title" />
        </label>

        <div className="field">
          <span>Category</span>
          <div className="chip-row">
            {Object.entries(CATEGORY_STYLE).map(([name, { hue, icon }]) => (
              <button
                type="button"
                key={name}
                className={`chip-btn ${form.category === name ? "active" : ""}`}
                style={{ "--chip": hue }}
                onClick={() => setForm((f) => ({ ...f, category: name }))}
              >
                {icon} {name}
              </button>
            ))}
          </div>
          <Err k="category" />
        </div>

        <label className="field">
          <span>Description</span>
          <textarea value={form.description} onChange={set("description")} required rows={5} maxLength={2000} placeholder="What will people learn? What should they bring?" />
          <small className="muted counter">{form.description.length}/2000</small>
          <Err k="description" />
        </label>

        <div className="field-row">
          <label className="field">
            <span>Date & time</span>
            <input type="datetime-local" value={form.datetime} onChange={set("datetime")} required />
            <Err k="datetime" />
          </label>
          <label className="field">
            <span>Duration</span>
            <select value={form.durationMinutes} onChange={set("durationMinutes")}>
              {[30, 45, 60, 90, 120, 180].map((m) => (
                <option key={m} value={m}>{m >= 60 ? `${m / 60} h` : `${m} min`}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="field-row">
          <div className="field">
            <span>Mode</span>
            <div className="segmented">
              {[["online", "Online"], ["in-person", "In person"]].map(([v, label]) => (
                <button type="button" key={v} className={form.mode === v ? "active" : ""} onClick={() => setForm((f) => ({ ...f, mode: v }))}>
                  {label}
                </button>
              ))}
            </div>
          </div>
          <label className="field">
            <span>Capacity</span>
            <input type="number" min={1} max={500} value={form.capacity} onChange={set("capacity")} required />
            <Err k="capacity" />
          </label>
        </div>

        <label className="field">
          <span>{form.mode === "online" ? "Meeting link (optional)" : "Address"}</span>
          <input value={form.location} onChange={set("location")} maxLength={200} placeholder={form.mode === "online" ? "https://meet.example.com/..." : "123 Main St, Community Hall"} />
        </label>

        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={() => navigate(-1)}>Cancel</button>
          <button className="btn btn-primary" disabled={busy}>
            {busy ? <span className="spinner sm" /> : editing ? "Save changes" : "Publish session"}
          </button>
        </div>
      </form>
    </div>
  );
}
