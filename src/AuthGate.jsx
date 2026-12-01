
import { useEffect, useState } from "react";
import { supabase } from "./supabaseClient.js";
import { LogOut, LockKeyhole, Mail, ScanSearch } from "lucide-react";
import "./AuthGate.css";

export default function AuthGate({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;

      if (error) setError(error.message);
      setSession(data?.session ?? null);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (mounted) setSession(newSession);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");

    try {
      if (mode === "register") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });

        if (error) throw error;

        if (data.session) {
          setMessage("Your account has been created.");
        } else {
          setMessage(
            "Registration successful. Check your email for a confirmation link before logging in."
          );
          setMode("login");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) throw error;
      }
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    setError("");
    const { error } = await supabase.auth.signOut();

    if (error) setError(error.message);
  };

  if (loading) {
    return (
      <div className="auth-loading">
        <ScanSearch size={30} />
        <p>Loading RepayPeek...</p>
      </div>
    );
  }

  if (!session) {
    return (
      <main className="auth-screen">
        <section className="auth-card">
          <div className="auth-brand">
            <div className="auth-logo">
              <ScanSearch size={27} />
            </div>
            <div>
              <h1>Repay<span>Peek</span></h1>
              <p>PEEK BEFORE YOU PAY</p>
            </div>
          </div>

          <div className="auth-heading">
            <span className="auth-eyebrow">YOUR FINANCIAL WORKSPACE</span>
            <h2>
              {mode === "login" ? "Welcome back." : "Create your account."}
            </h2>
            <p>
              {mode === "login"
                ? "Sign in to access your RepayPeek workspace."
                : "Create an account to start saving your calculations."}
            </p>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>
            <label htmlFor="auth-email">EMAIL ADDRESS</label>
            <div className="auth-input-wrap">
              <Mail size={18} />
              <input
                id="auth-email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                required
              />
            </div>

            <label htmlFor="auth-password">PASSWORD</label>
            <div className="auth-input-wrap">
              <LockKeyhole size={18} />
              <input
                id="auth-password"
                type="password"
                placeholder="At least 6 characters"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                minLength={6}
                required
              />
            </div>

            {error && <div className="auth-error">{error}</div>}
            {message && <div className="auth-message">{message}</div>}

            <button className="auth-submit" type="submit" disabled={busy}>
              {busy
                ? "Please wait..."
                : mode === "login"
                  ? "Sign in"
                  : "Create account"}
            </button>
          </form>

          <div className="auth-switch">
            {mode === "login" ? "New to RepayPeek?" : "Already have an account?"}
            <button
              type="button"
              onClick={() => {
                setMode(mode === "login" ? "register" : "login");
                setError("");
                setMessage("");
              }}
            >
              {mode === "login" ? "Create account" : "Sign in"}
            </button>
          </div>

          <p className="auth-footnote">
            Your calculations are private to your account.
          </p>
        </section>
      </main>
    );
  }

  return (
    <div className="authenticated-app">
      <div className="account-bar">
        <div className="account-info">
          <span className="account-status" />
          <span>Signed in as <strong>{session.user.email}</strong></span>
        </div>
        <button className="logout-button" onClick={handleLogout}>
          <LogOut size={16} />
          Sign out
        </button>
      </div>

      {error && <div className="account-error">{error}</div>}

      {children}
    </div>
  );
}
