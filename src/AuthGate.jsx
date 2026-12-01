
import { useEffect, useState } from "react";
import {
  LogOut,
  LockKeyhole,
  Mail,
  ScanSearch,
  UserRound,
  CalendarDays,
  Camera,
  ShieldCheck,
  ChevronLeft,
  LayoutDashboard,
} from "lucide-react";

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
  const [profileLoading, setProfileLoading] = useState(false);

  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [profile, setProfile] = useState(null);
  const [editingProfile, setEditingProfile] = useState(false);

  const [firstName, setFirstName] = useState("");
  const [surname, setSurname] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [gender, setGender] = useState("");

  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarUrl, setAvatarUrl] = useState("");

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const user = session?.user;
  const verified = isVerifiedUser(user);

  // AUTHENTICATION SESSION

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

  // PROFILE LOADING

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      if (!user || !verified) {
        setProfile(null);
        setAvatarUrl("");
        setProfileLoading(false);
        return;
      }

      setProfileLoading(true);
      setError("");

      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .maybeSingle();

        if (error) throw error;
        if (!active) return;

        setProfile(data);

        setFirstName(
          data?.first_name ||
            user.user_metadata?.full_name?.split(" ")[0] ||
            user.user_metadata?.given_name ||
            ""
        );

        setSurname(
          data?.surname ||
            user.user_metadata?.family_name ||
            user.user_metadata?.full_name
              ?.split(" ")
              .slice(1)
              .join(" ") ||
            ""
        );

        setDateOfBirth(data?.date_of_birth || "");
        setGender(data?.gender || "");

        if (data?.avatar_path) {
          const { data: signedData, error: signedError } =
            await supabase.storage
              .from("avatars")
              .createSignedUrl(data.avatar_path, 3600);

          if (signedError) throw signedError;

          if (active) {
            setAvatarUrl(signedData?.signedUrl || "");
          }
        } else if (active) {
          setAvatarUrl(user.user_metadata?.avatar_url || "");
        }

        if (!data) {
          setEditingProfile(true);
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Could not load your profile.");
        }
      } finally {
        if (active) setProfileLoading(false);
      }
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, [user?.id, verified]);

  // EMAIL AND PASSWORD AUTHENTICATION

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
            "Registration successful. Please check your email and confirm your account before signing in."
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

  // GOOGLE AUTHENTICATION

  const handleGoogleLogin = async () => {
    setBusy(true);
    setError("");
    setMessage("");

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: window.location.origin,
          queryParams: {
            access_type: "offline",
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

  // RESEND VERIFICATION EMAIL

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

      setMessage("A new confirmation email has been sent.");
    } catch (err) {
      setError(err.message || "Could not resend confirmation email.");
    } finally {
      setBusy(false);
    }
  };

  // PROFILE PICTURE SELECTION

  const handleAvatarChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError("Please choose a JPG, PNG or WEBP image.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Your profile picture must be smaller than 5 MB.");
      return;
    }

    setAvatarFile(file);
    setAvatarUrl(URL.createObjectURL(file));
    setError("");
  };

  // SAVE PROFILE

  const handleProfileSave = async (event) => {
    event.preventDefault();

    setBusy(true);
    setError("");
    setMessage("");

    try {
      if (!firstName.trim() || !surname.trim()) {
        throw new Error("Please enter your first name and surname.");
      }

      if (!dateOfBirth || !gender) {
        throw new Error("Please complete your date of birth and gender.");
      }

      if (new Date(dateOfBirth) > new Date()) {
        throw new Error("Date of birth cannot be in the future.");
      }

      let avatarPath = profile?.avatar_path || null;

      if (avatarFile) {
        const extension =
          avatarFile.type === "image/png"
            ? "png"
            : avatarFile.type === "image/webp"
              ? "webp"
              : "jpg";

        const newPath = `${user.id}/${crypto.randomUUID()}.${extension}`;

        const { error: uploadError } = await supabase.storage
          .from("avatars")
          .upload(newPath, avatarFile, {
            contentType: avatarFile.type,
            upsert: false,
          });

        if (uploadError) throw uploadError;

        avatarPath = newPath;
      }

      const profileData = {
        id: user.id,
        first_name: firstName.trim(),
        surname: surname.trim(),
        date_of_birth: dateOfBirth,
        gender,
        avatar_path: avatarPath,
        updated_at: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from("profiles")
        .upsert(profileData)
        .select()
        .single();

      if (error) throw error;

      setProfile(data);
      setAvatarFile(null);

      if (data.avatar_path) {
        const { data: signedData, error: signedError } =
          await supabase.storage
            .from("avatars")
            .createSignedUrl(data.avatar_path, 3600);

        if (signedError) throw signedError;

        setAvatarUrl(signedData?.signedUrl || "");
      }

      // Keep the form visible so the user can click Go to Dashboard.
      setEditingProfile(true);
      setMessage("Your profile has been saved successfully.");
    } catch (err) {
      setError(err.message || "Could not save your profile.");
    } finally {
      setBusy(false);
    }
  };

  // GO TO DASHBOARD

  const handleGoToDashboard = async () => {
    setBusy(true);
    setError("");
    setMessage("");

    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

      if (error) throw error;

      if (!data) {
        throw new Error(
          "Your profile could not be found. Please save your profile again."
        );
      }

      if (
        !data.first_name ||
        !data.surname ||
        !data.date_of_birth ||
        !data.gender
      ) {
        throw new Error(
          "Your profile is incomplete. Please complete all required details."
        );
      }

      setProfile(data);
      setFirstName(data.first_name);
      setSurname(data.surname);
      setDateOfBirth(data.date_of_birth);
      setGender(data.gender);

      if (data.avatar_path) {
        const { data: signedData, error: signedError } =
          await supabase.storage
            .from("avatars")
            .createSignedUrl(data.avatar_path, 3600);

        if (signedError) throw signedError;

        setAvatarUrl(signedData?.signedUrl || "");
      }

      setEditingProfile(false);
      setMessage("");
      setError("");
    } catch (err) {
      setError(err.message || "Could not open your dashboard.");
    } finally {
      setBusy(false);
    }
  };

  // SIGN OUT

  const handleLogout = async () => {
    setError("");
    setMessage("");

    const { error } = await supabase.auth.signOut();

    if (error) setError(error.message);
  };

  // LOADING SCREEN

  if (loading) {
    return (
      <div className="auth-loading">
        <ScanSearch size={30} />
        <p>Loading RepayPeek...</p>
      </div>
    );
  }

  // LOGIN AND REGISTRATION SCREEN

  if (!session) {
    return (
      <main className="auth-screen">
        <section className="auth-card">
          <div className="auth-brand">
            <div className="auth-logo">
              <ScanSearch size={27} />
            </div>

            <div>
              <h1>
                Repay<span>Peek</span>
              </h1>
              <p>PEEK BEFORE YOU PAY</p>
            </div>
          </div>

          <div className="auth-heading">
            <span className="auth-eyebrow">
              YOUR FINANCIAL WORKSPACE
            </span>

            <h2>
              {mode === "login"
                ? "Welcome back."
                : "Create your account."}
            </h2>

            <p>
              {mode === "login"
                ? "Sign in to access your RepayPeek workspace."
                : "Create an account to start saving your calculations."}
            </p>
          </div>

          <button
            type="button"
            className="auth-google"
            onClick={handleGoogleLogin}
            disabled={busy}
          >
            <svg
              width="19"
              height="19"
              viewBox="0 0 48 48"
              aria-hidden="true"
            >
              <path
                fill="#EA4335"
                d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"
              />
              <path
                fill="#4285F4"
                d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.27 5.47-4.78 7.15l7.72 5.99c4.51-4.17 7.1-10.3 7.1-17.61Z"
              />
              <path
                fill="#FBBC05"
                d="M10.53 28.59a14.4 14.4 0 0 1 0-9.18l-7.98-6.19a24 24 0 0 0 0 21.56l7.98-6.19Z"
              />
              <path
                fill="#34A853"
                d="M24 48c6.47 0 11.92-2.13 15.88-5.8l-7.72-5.99c-2.14 1.43-4.89 2.27-8.16 2.27-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"
              />
            </svg>

            {busy ? "Please wait..." : "Continue with Google"}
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
                  mode === "login"
                    ? "current-password"
                    : "new-password"
                }
                minLength={6}
                required
              />
            </div>

            {error && <div className="auth-error">{error}</div>}
            {message && <div className="auth-message">{message}</div>}

            <button
              className="auth-submit"
              type="submit"
              disabled={busy}
            >
              {busy
                ? "Please wait..."
                : mode === "login"
                  ? "Sign in"
                  : "Create account"}
            </button>
          </form>

          <div className="auth-switch">
            {mode === "login"
              ? "New to RepayPeek?"
              : "Already have an account?"}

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

  // EMAIL VERIFICATION SCREEN

  if (!verified) {
    return (
      <main className="auth-screen">
        <section className="auth-card">
          <div className="auth-brand">
            <div className="auth-logo">
              <Mail size={27} />
            </div>

            <div>
              <h1>
                Repay<span>Peek</span>
              </h1>
              <p>PEEK BEFORE YOU PAY</p>
            </div>
          </div>

          <div className="auth-status-card">
            <ShieldCheck size={35} />

            <h2>Verify your email</h2>

            <p>
              We've sent a confirmation link to{" "}
              <strong>{user?.email}</strong>.
              Please confirm your email before accessing RepayPeek.
            </p>
          </div>

          {error && <div className="auth-error">{error}</div>}
          {message && <div className="auth-message">{message}</div>}

          <button
            className="auth-submit"
            onClick={resendVerification}
            disabled={busy}
          >
            {busy ? "Sending..." : "Resend confirmation email"}
          </button>

          <button
            className="auth-switch"
            onClick={handleLogout}
          >
            Sign out
          </button>
        </section>
      </main>
    );
  }

  // PROFILE LOADING SCREEN

  if (profileLoading) {
    return (
      <div className="auth-loading">
        <ScanSearch size={30} />
        <p>Loading your profile...</p>
      </div>
    );
  }

  // PROFILE COMPLETION AND EDITING

  if (!profile || editingProfile) {
    return (
      <main className="auth-screen">
        <section className="auth-card profile-card">
          <div className="auth-brand">
            <div className="auth-logo">
              <ScanSearch size={27} />
            </div>

            <div>
              <h1>
                Repay<span>Peek</span>
              </h1>
              <p>COMPLETE YOUR PROFILE</p>
            </div>
          </div>

          <div className="auth-heading">
            <span className="auth-eyebrow">
              ACCOUNT INFORMATION
            </span>

            <h2>
              {profile ? "Update your profile." : "Let's get to know you."}
            </h2>

            <p>
              Complete your details before accessing your financial workspace.
            </p>
          </div>

          <form className="auth-form" onSubmit={handleProfileSave}>
            <div className="avatar-picker">
              <div className="account-avatar">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="Profile" />
                ) : (
                  <UserRound size={35} />
                )}
              </div>

              <label className="avatar-upload-button">
                <Camera size={16} />
                Upload profile picture

                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleAvatarChange}
                  hidden
                />
              </label>

              <p>JPG, PNG or WEBP. Maximum 5 MB.</p>
            </div>

            <label htmlFor="profile-first-name">FIRST NAME</label>

            <div className="auth-input-wrap">
              <UserRound size={18} />

              <input
                id="profile-first-name"
                type="text"
                placeholder="First name"
                value={firstName}
                onChange={(event) => setFirstName(event.target.value)}
                required
              />
            </div>

            <label htmlFor="profile-surname">SURNAME</label>

            <div className="auth-input-wrap">
              <UserRound size={18} />

              <input
                id="profile-surname"
                type="text"
                placeholder="Surname"
                value={surname}
                onChange={(event) => setSurname(event.target.value)}
                required
              />
            </div>

            <label htmlFor="profile-dob">DATE OF BIRTH</label>

            <div className="auth-input-wrap">
              <CalendarDays size={18} />

              <input
                id="profile-dob"
                type="date"
                value={dateOfBirth}
                max={new Date().toISOString().split("T")[0]}
                onChange={(event) => setDateOfBirth(event.target.value)}
                required
              />
            </div>

            <label htmlFor="profile-gender">GENDER</label>

            <div className="auth-input-wrap">
              <UserRound size={18} />

              <select
                id="profile-gender"
                value={gender}
                onChange={(event) => setGender(event.target.value)}
                required
              >
                <option value="">Select gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Non-binary">Non-binary</option>
                <option value="Prefer not to say">
                  Prefer not to say
                </option>
              </select>
            </div>

            {error && <div className="auth-error">{error}</div>}
            {message && <div className="auth-message">{message}</div>}

            <button
              className="auth-submit"
              type="submit"
              disabled={busy}
            >
              {busy ? "Saving profile..." : "Save profile"}
            </button>

            {profile && (
              <button
                type="button"
                className="auth-switch"
                onClick={() => {
                  setEditingProfile(false);
                  setError("");
                  setMessage("");
                  setAvatarFile(null);
                }}
              >
                <ChevronLeft size={16} />
                Back to RepayPeek
              </button>
            )}

            {profile && (
              <button
                type="button"
                className="account-edit-button"
                onClick={handleGoToDashboard}
                disabled={busy}
                style={{
                  width: "100%",
                  marginTop: "12px",
                  padding: "14px 18px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "9px",
                  fontSize: "15px",
                  fontWeight: "700",
                  cursor: busy ? "wait" : "pointer",
                }}
              >
                <LayoutDashboard size={18} />
                {busy ? "Opening dashboard..." : "Go to Dashboard"}
              </button>
            )}
          </form>

          <p className="auth-footnote">
            Your profile information is private and protected.
          </p>
        </section>
      </main>
    );
  }

  // AUTHENTICATED REPAYPEEK WORKSPACE

  return (
    <div className="authenticated-app">
      <div className="account-bar">
        <div className="account-info">
          <div className="account-avatar">
            {avatarUrl ? (
              <img src={avatarUrl} alt="Profile" />
            ) : (
              <UserRound size={20} />
            )}
          </div>

          <div>
            <strong>
              {profile.first_name} {profile.surname}
            </strong>

            <span>{user.email}</span>
          </div>
        </div>

        <div className="account-actions">
          <button
            className="account-edit-button"
            onClick={() => {
              setEditingProfile(true);
              setError("");
              setMessage("");
            }}
          >
            Edit profile
          </button>

          <button
            className="logout-button"
            onClick={handleLogout}
          >
            <LogOut size={16} />
            Sign out
          </button>
        </div>
      </div>

      {error && <div className="account-error">{error}</div>}
      {message && <div className="auth-message">{message}</div>}

      {children}
    </div>
  );
}
