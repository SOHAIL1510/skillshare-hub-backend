import { Route, Routes, useLocation } from "react-router-dom";
import { useEffect } from "react";
import Scene3D from "./components/Scene3D.jsx";
import Navbar from "./components/Navbar.jsx";
import RequireAuth from "./components/RequireAuth.jsx";
import Home from "./pages/Home.jsx";
import Explore from "./pages/Explore.jsx";
import AuthPage from "./pages/AuthPage.jsx";
import SessionForm from "./pages/SessionForm.jsx";
import SessionDetail from "./pages/SessionDetail.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import NotFound from "./pages/NotFound.jsx";

export default function App() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <>
      <Scene3D variant={pathname === "/" ? "hero" : "page"} />
      <div className="vignette" aria-hidden="true" />
      <Navbar />
      <main key={pathname} className="route-fade">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/explore" element={<Explore />} />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
          <Route path="/sessions/new" element={<RequireAuth><SessionForm /></RequireAuth>} />
          <Route path="/sessions/:id/edit" element={<RequireAuth><SessionForm /></RequireAuth>} />
          <Route path="/sessions/:id" element={<SessionDetail />} />
          <Route path="/dashboard" element={<RequireAuth><Dashboard /></RequireAuth>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <footer className="footer">
        <span>© {new Date().getFullYear()} SkillShare Hub</span>
        <span className="muted">Teach what you know. Learn what you love.</span>
      </footer>
    </>
  );
}
