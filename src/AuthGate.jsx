
import { useEffect, useState } from "react";
import { LogOut, LockKeyhole, Mail, ScanSearch } from "lucide-react";
import { supabase } from "./supabaseClient.js";
import "./AuthGate.css";

function isVerifiedUser(user) {
  if (!user) return false;

  const provider =
    user.app_metadata?.provider ||
    user.identities?.[0]?.provider;

  if (provider === "google") return true;

  return Boolean(user.email_confirmed_at || user.confirmed_at);
}

export default function AuthGate({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const user = session?.user;
  const verified = isVerifiedUser(user);

  useEffect(() => {
    let mounted = true;

    async function loadSession() {
      const { data, error } = await supabase.auth.getSession();

      if (!mounted) return;

      if (error) setError(error.message);
      setSession(data?.session ?? null);
      setLoading(false);
    }

    loadSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (mounted) {
        setSession(newSession);
        setError("");
        setMessage("");
      }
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
          setMessage("Account created successfully.");
        } else {
          setMessage("Check your email to confirm your account.");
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
      setError(err.message || "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleLogin = async () => {
    setBusy(true);
    setError("");

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: window.location.origin,
          queryParams: {
            prompt: "select_account",
          },
        },
      });

      if (error) throw error;
    } catch (err) {
      setError(err.message || "Google sign-in failed.");
      setBusy(false);
    }
  };

  const resendVerification = async () => {
    setBusy(true);
    setError("");
    setMessage("");

    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: user?.email || email.trim(),
      });

      if (error) throw error;
      setMessage("Confirmation email sent.");
    } catch (err) {
      setError(err.message || "Could not send email.");
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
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
            <h2>{mode === "login" ? "Welcome back." : "Create your account."}</h2>
            <p>Sign in to access your RepayPeek workspace.</p>
          </div>

          <button
            type="button"
            className="auth-google"
            onClick={handleGoogleLogin}
            disabled={busy}
          >
            <svg width="19" height="19" viewBox="0 0 48 48">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"/>
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.27 5.47-4.78 7.15l7.72 5.99c4.51-4.17 7.1-10.3 7.1-17.61Z"/>
              <path fill="#FBBC05" d="M10.53 28.59a14.4 14.4 0 0 1 0-9.18l-7.98-6.19a24 24 0 0 0 0 21.56l7.98-6.19Z"/>
              <path fill="#34A853" d="M24 48c6.47 0 11.92-2.13 15.88-5.8l-7.72-5.99c-2.14 1.43-4.89 2.27-8.16 2.27-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"/>
            </svg>
            Continue with Google
          </button>

          <div className="auth-divider">
            <span>OR CONTINUE WITH EMAIL</span>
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
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <label htmlFor="auth-password">PASSWORD</label>
            <div className="auth-input-wrap">
              <LockKeyhole size={18} />
              <input
                id="auth-password"
                type="password"
                placeholder="Your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={6}
                required
              />
            </div>

            {error && <div className="auth-error">{error}</div>}
            {message && <div className="auth-message">{message}</div>}

            <button className="auth-submit" type="submit" disabled={busy}>
              {busy ? "Please wait..." : mode === "login" ? "Sign in" : "Create account"}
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
        </section>
      </main>
    );
  }

  if (!verified) {
    return (
      <main className="auth-screen">
        <section className="auth-card">
          <div className="auth-brand">
            <div className="auth-logo"><Mail size={27} /></div>
            <div>
              <h1>Repay<span>Peek</span></h1>
              <p>PEEK BEFORE YOU PAY</p>
            </div>
          </div>

          <div className="auth-status-card">
            <h2>Verify your email</h2>
            <p>Please confirm your email address: <strong>{user?.email}</strong></p>
          </div>

          {error && <div className="auth-error">{error}</div>}
          {message && <div className="auth-message">{message}</div>}

          <button className="auth-submit" onClick={resendVerification} disabled={busy}>
            {busy ? "Sending..." : "Resend confirmation email"}
          </button>

          <button className="auth-switch" onClick={handleLogout}>
            Sign out
          </button>
        </section>
      </main>
    );
  }

  return (
    <div className="authenticated-app">
      <div className="account-bar">
        <div className="account-info">
          <div className="account-avatar">RP</div>
          <div>
            <strong>RepayPeek Workspace</strong>
            <span>{user.email}</span>
          </div>
        </div>

        <button className="logout-button" onClick={handleLogout}>
          <LogOut size={16} />
          Sign out
        </button>
      </div>

      {children}
    </div>
  );
}
