import { useEffect, useState } from "react";
import WordbookWorkspace from "./WordbookWorkspace";
import { api, authStorage } from "./lib/api";

const emptyForm = {
  email: "",
  password: ""
};

function AuthPage({
  mode,
  form,
  error,
  submitting,
  onChange,
  onSubmit,
  onToggle
}) {
  const isLogin = mode === "login";

  return (
    <main className="auth-layout">
      <section className="auth-card">
        <div className="auth-brand">
          <div className="brand-lockup">
            <span className="brand-mark">E</span>
            <span className="brand-name">English Ledger</span>
          </div>
          <span className="auth-kicker">{isLogin ? "Welcome back" : "Create account"}</span>
          <h1>{isLogin ? "Sign in to continue learning" : "Build your personal wordbook library"}</h1>
          <p>
            A calmer, more practical way to learn English through vocabulary,
            expressions, and review that fits everyday life.
          </p>
        </div>

        {error ? <div className="notice notice--error">{error}</div> : null}

        <form className="auth-form" onSubmit={onSubmit}>
          <label className="field-label">
            Email
            <input
              className="text-input"
              type="email"
              value={form.email}
              onChange={(event) => onChange("email", event.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
            />
          </label>

          <label className="field-label">
            Password
            <input
              className="text-input"
              type="password"
              value={form.password}
              onChange={(event) => onChange("password", event.target.value)}
              placeholder="At least 6 characters"
              autoComplete={isLogin ? "current-password" : "new-password"}
            />
          </label>

          <button type="submit" className="primary-button" disabled={submitting}>
            {submitting
              ? isLogin
                ? "Logging in..."
                : "Creating account..."
              : isLogin
                ? "Log in"
                : "Create account"}
          </button>
        </form>

        <button type="button" className="auth-toggle" onClick={onToggle}>
          {isLogin
            ? "Need an account? Switch to register"
            : "Already have an account? Switch to log in"}
        </button>
      </section>
    </main>
  );
}

export default function AppRoot() {
  const [booting, setBooting] = useState(true);
  const [user, setUser] = useState(null);
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      const token = authStorage.getToken();
      if (!token) {
        if (active) {
          setBooting(false);
        }
        return;
      }

      try {
        const { user: currentUser } = await api.me();
        if (active) {
          setUser(currentUser);
        }
      } catch (_error) {
        authStorage.clearToken();
      } finally {
        if (active) {
          setBooting(false);
        }
      }
    }

    restoreSession();

    return () => {
      active = false;
    };
  }, []);

  function updateForm(key, value) {
    setForm((current) => ({
      ...current,
      [key]: value
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!form.email.trim() || !form.password) {
      setError("Please enter both email and password.");
      return;
    }

    if (mode === "register" && form.password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      const action = mode === "login" ? api.login : api.register;
      const result = await action({
        email: form.email.trim(),
        password: form.password
      });

      authStorage.setToken(result.token);
      setUser(result.user);
      setForm(emptyForm);
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setSubmitting(false);
    }
  }

  function handleLogout() {
    authStorage.clearToken();
    setUser(null);
    setMode("login");
    setForm(emptyForm);
    setError("");
  }

  if (booting) {
    return (
      <main className="loading-shell">
        <p>Checking your session...</p>
      </main>
    );
  }

  if (!user) {
    return (
      <AuthPage
        mode={mode}
        form={form}
        error={error}
        submitting={submitting}
        onChange={updateForm}
        onSubmit={handleSubmit}
        onToggle={() => {
          setMode((current) => (current === "login" ? "register" : "login"));
          setError("");
        }}
      />
    );
  }

  return <WordbookWorkspace currentUser={user} onLogout={handleLogout} />;
}
