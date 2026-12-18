import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth.jsx";
import { useToast } from "../components/Toast.jsx";

export default function AuthPage({ mode }) {
  const isLogin = mode === "login";
  const { login, register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setErrors({});
    if (!isLogin && form.password.length < 8) {
      setErrors({ password: "Password must be at least 8 characters" });
      return;
    }
    setBusy(true);
    try {
      const user = isLogin
        ? await login(form.email, form.password)
        : await register(form.name, form.email, form.password);
      toast(isLogin ? `Welcome back, ${user.name}!` : `Welcome aboard, ${user.name}!`, "success");
      navigate(location.state?.from || "/explore", { replace: true });
    } catch (err) {
      setError(err.message);
      if (err.details) setErrors(err.details);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page center">
      <form className="card auth-card" onSubmit={onSubmit} noValidate>
        <div className="auth-orb" aria-hidden="true" />
        <h1>{isLogin ? "Welcome back" : "Join SkillShare Hub"}</h1>
        <p className="muted">{isLogin ? "Log in to join and host sessions." : "Start teaching and learning in minutes."}</p>
        {error && <div className="alert">{error}</div>}
        {!isLogin && (
          <label className="field">
            <span>Name</span>
            <input value={form.name} onChange={set("name")} required autoComplete="name" placeholder="Ada Lovelace" />
            {errors.name && <small className="field-error">{errors.name}</small>}
          </label>
        )}
        <label className="field">
          <span>Email</span>
          <input type="email" value={form.email} onChange={set("email")} required autoComplete="email" placeholder="you@example.com" />
          {errors.email && <small className="field-error">{errors.email}</small>}
        </label>
        <label className="field">
          <span>Password</span>
          <input
            type="password"
            value={form.password}
            onChange={set("password")}
            required
            minLength={isLogin ? undefined : 8}
            autoComplete={isLogin ? "current-password" : "new-password"}
            placeholder={isLogin ? "••••••••" : "At least 8 characters"}
          />
          {errors.password && <small className="field-error">{errors.password}</small>}
        </label>
        <button className="btn btn-primary btn-block" disabled={busy}>
          {busy ? <span className="spinner sm" /> : isLogin ? "Log in" : "Create account"}
        </button>
        <p className="muted small center-text">
          {isLogin ? "New here? " : "Already have an account? "}
          <Link to={isLogin ? "/register" : "/login"} state={location.state}>
            {isLogin ? "Create an account" : "Log in"}
          </Link>
        </p>
      </form>
    </div>
  );
}
