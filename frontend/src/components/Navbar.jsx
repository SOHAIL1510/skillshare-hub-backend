import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth.jsx";
import { initials } from "../lib/format.js";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const close = () => setOpen(false);

  return (
    <header className={`nav ${scrolled ? "nav-scrolled" : ""}`}>
      <Link to="/" className="brand" onClick={close}>
        <span className="brand-mark" aria-hidden="true" />
        SkillShare<span className="grad-text">Hub</span>
      </Link>
      <button className="nav-toggle" aria-label="Toggle menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span />
        <span />
      </button>
      <nav className={`nav-links ${open ? "open" : ""}`}>
        <NavLink to="/explore" onClick={close}>Explore</NavLink>
        {user ? (
          <>
            <NavLink to="/dashboard" onClick={close}>My sessions</NavLink>
            <Link to="/sessions/new" className="btn btn-primary btn-sm" onClick={close}>+ Host a session</Link>
            <div className="nav-user">
              <span className="avatar" title={user.name}>{initials(user.name)}</span>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  logout();
                  close();
                  navigate("/");
                }}
              >
                Log out
              </button>
            </div>
          </>
        ) : (
          <>
            <NavLink to="/login" onClick={close}>Log in</NavLink>
            <Link to="/register" className="btn btn-primary btn-sm" onClick={close}>Get started</Link>
          </>
        )}
      </nav>
    </header>
  );
}
