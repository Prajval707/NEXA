import { Routes, Route, Navigate } from "react-router-dom";
import SignUp from "./pages/SignUp";
import SignIn from "./pages/SignIn";
import Customize from "./pages/Customize";
import Home from "./pages/Home";
import { useContext } from "react";
import { UserDataContext } from "./context/userDataContext";
import Button from "./components/ui/Button";
import AlertBanner from "./components/ui/AlertBanner";

function App() {
  const { userData, loading, sessionError, retrySessionCheck } =
    useContext(UserDataContext);

  if (loading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="min-h-dvh w-full bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col items-center justify-center gap-4 px-4"
      >
        <div
          aria-hidden="true"
          className="w-12 h-12 rounded-2xl bg-[var(--accent-solid)] text-[var(--accent-solid-ink)] flex items-center justify-center font-bold text-lg animate-nexa-breathe"
          style={{ fontFamily: "Sora, sans-serif" }}
        >
          N
        </div>
        <p className="text-sm text-[var(--text-secondary)] tracking-wide">
          Connecting to NEXA...
        </p>
      </div>
    );
  }

  if (sessionError) {
    return (
      <div className="min-h-dvh w-full bg-[var(--bg-canvas)] text-[var(--text-primary)] flex items-center justify-center px-4">
        <div className="w-full max-w-md rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 flex flex-col items-center text-center gap-4 shadow-2xl">
          <div
            aria-hidden="true"
            className="w-12 h-12 rounded-2xl bg-[var(--bg-canvas)] border-2 border-[var(--text-primary)] text-[var(--text-primary)] flex items-center justify-center font-bold text-lg"
            style={{ fontFamily: "Sora, sans-serif" }}
          >
            !
          </div>
          <h1 className="text-xl font-bold text-[var(--text-primary)]">
            Connection Issue
          </h1>
          <AlertBanner variant="error">{sessionError}</AlertBanner>
          <Button
            variant="primary"
            size="md"
            onClick={retrySessionCheck}
            className="w-full sm:w-auto min-w-[160px]"
          >
            Retry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <Routes>
      <Route
        path="/signup"
        element={!userData ? <SignUp /> : <Navigate to="/" replace />}
      />
      <Route
        path="/signin"
        element={!userData ? <SignIn /> : <Navigate to="/" replace />}
      />
      <Route
        path="/customize"
        element={userData ? <Customize /> : <Navigate to="/signin" replace />}
      />
      <Route
        path="/customize2"
        element={<Navigate to="/customize" replace />}
      />
      <Route
        path="/"
        element={
          userData ? (
            userData.assistantImage && userData.assistantName ? (
              <Home />
            ) : (
              <Navigate to="/customize" replace />
            )
          ) : (
            <Navigate to="/signin" replace />
          )
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
