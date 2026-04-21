import { useEffect, useState } from "react";
import WordbookLibraryScreen from "./WordbookLibraryScreen";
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
    <main className="app-shell auth-shell">
      <section className="hero auth-hero">
        <div className="hero__copy">
          <span className="eyebrow">American Life English</span>
          <h1>Build natural English for studying and living in the US.</h1>
          <p>
            Save your own wordbooks, keep review progress separate, and practice the
            kind of English that actually shows up in campus life and everyday living.
          </p>
        </div>

        <div className="panel auth-card">
          <div className="auth-card__header">
            <span className="eyebrow">{isLogin ? "Welcome Back" : "Create Account"}</span>
            <h2>{isLogin ? "Log in" : "Register"}</h2>
            <p>
              {isLogin
                ? "Use your email and password to continue learning."
                : "Create an account to keep your own wordbooks and progress."}
            </p>
          </div>

          {error ? <div className="error-banner">{error}</div> : null}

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

            <button type="submit" disabled={submitting}>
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
        </div>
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
      <main className="app-shell loading-shell">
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

  return (
    <>
      <div className="app-shell app-shell--tight">
        <div className="app-topbar">
          <div className="app-topbar__brand">
            <span className="eyebrow">Signed In</span>
            <strong>{user.email}</strong>
          </div>
          <button type="button" className="secondary-button" onClick={handleLogout}>
            Log out
          </button>
        </div>
      </div>
      <WordbookLibraryScreen />
    </>
  );
}
