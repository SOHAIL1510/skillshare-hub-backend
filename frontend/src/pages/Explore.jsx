import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { sessionsApi } from "../lib/api.js";
import { CATEGORY_STYLE } from "../lib/format.js";
import SessionCard from "../components/SessionCard.jsx";
import SessionGridSkeleton from "../components/SessionGridSkeleton.jsx";
import Reveal from "../components/Reveal.jsx";

export default function Explore() {
  const [params, setParams] = useSearchParams();
  const category = params.get("category") || "";
  const mode = params.get("mode") || "";
  const page = Number(params.get("page")) || 1;
  const showPast = params.get("past") === "1";
  const [q, setQ] = useState(params.get("q") || "");
  const [debouncedQ, setDebouncedQ] = useState(q);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q.trim()), 300);
    return () => clearTimeout(t);
  }, [q]);

  const update = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!("page" in patch)) next.delete("page");
    setParams(next, { replace: true });
  };

  useEffect(() => {
    if ((params.get("q") || "") !== debouncedQ) update({ q: debouncedQ });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQ]);

  useEffect(() => {
    const ctrl = new AbortController();
    setData(null);
    setError("");
    sessionsApi
      .list({ q: debouncedQ, category, mode, page, limit: 12, upcoming: showPast ? "" : "true" }, ctrl.signal)
      .then(setData)
      .catch((e) => e.name !== "AbortError" && setError(e.message));
    return () => ctrl.abort();
  }, [debouncedQ, category, mode, page, showPast]);

  return (
    <div className="page">
      <Reveal className="page-head">
        <h1>Explore sessions</h1>
        <p className="muted">Find something new to learn this week.</p>
      </Reveal>

      <div className="filters card">
        <div className="search">
          <span aria-hidden="true">⌕</span>
          <input
            type="search"
            placeholder="Search by title or description…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Search sessions"
          />
        </div>
        <div className="chip-row" role="group" aria-label="Category">
          <button className={`chip-btn ${!category ? "active" : ""}`} onClick={() => update({ category: "" })}>All</button>
          {Object.entries(CATEGORY_STYLE).map(([name, { hue }]) => (
            <button
              key={name}
              className={`chip-btn ${category === name ? "active" : ""}`}
              style={{ "--chip": hue }}
              onClick={() => update({ category: category === name ? "" : name })}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="filter-row">
          <div className="segmented" role="group" aria-label="Mode">
            {[["", "Any"], ["online", "Online"], ["in-person", "In person"]].map(([v, label]) => (
              <button key={label} className={mode === v ? "active" : ""} onClick={() => update({ mode: v })}>{label}</button>
            ))}
          </div>
          <label className="toggle">
            <input type="checkbox" checked={showPast} onChange={(e) => update({ past: e.target.checked ? "1" : "" })} />
            <span /> Include past sessions
          </label>
        </div>
      </div>

      {error && <div className="alert">{error}</div>}
      {!data && !error && <SessionGridSkeleton />}
      {data && data.items.length === 0 && (
        <div className="empty card">
          <h3>No sessions match</h3>
          <p className="muted">Try a different search or clear your filters.</p>
        </div>
      )}
      {data && data.items.length > 0 && (
        <>
          <p className="muted small results-count">{data.total} session{data.total === 1 ? "" : "s"}</p>
          <div className="grid">
            {data.items.map((s, i) => (
              <Reveal key={s.id} delay={(i % 3) * 70}>
                <SessionCard session={s} />
              </Reveal>
            ))}
          </div>
          {data.pages > 1 && (
            <div className="pager">
              <button className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => update({ page: String(page - 1) })}>← Prev</button>
              <span className="muted small">Page {page} of {data.pages}</span>
              <button className="btn btn-ghost btn-sm" disabled={page >= data.pages} onClick={() => update({ page: String(page + 1) })}>Next →</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
