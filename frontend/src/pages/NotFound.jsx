import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="page center">
      <div className="card empty">
        <div className="big-404 grad-text">404</div>
        <h2>Lost in space</h2>
        <p className="muted">That page drifted out of orbit.</p>
        <Link to="/" className="btn btn-primary">Back home</Link>
      </div>
    </div>
  );
}
