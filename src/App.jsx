
import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Camera,
  CheckCircle2,
  ChevronLeft,
  LockKeyhole,
  LogOut,
  Mail,
  ScanSearch,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { supabase } from "./supabaseClient.js";
import "./AuthGate.css";

const GENDER_OPTIONS = [
  "Male",
  "Female",
  "Non-binary",
  "Prefer not to say",
];

const EMPTY_PROFILE = {
  first_name: "",
  surname: "",
  date_of_birth: "",
  gender: "",
  avatar_path: null,
};

function getGoogleAvatar(user) {
  const metadata = user?.user_metadata || {};
  return metadata.avatar_url || metadata.picture || "";
}

function getGoogleName(user) {
  const metadata = user?.user_metadata || {};
  const fullName = metadata.full_name || metadata.name || "";
  const parts = fullName.trim().split(/\s+/).filter(Boolean);

  return {
    first_name: metadata.given_name || parts[0] || "",
    surname:
      metadata.family_name ||
      (parts.length > 1 ? parts.slice(1).join(" ") : ""),
  };
}

function isVerifiedUser(user) {
  if (!user) return false;

  if (user.email_confirmed_at || user.confirmed_at) {
    return true;
  }

  // Supabase treats a successful Google OAuth identity as verified.
  const provider = user.app_metadata?.provider;
  return Boolean(provider && provider !== "email");
}

function isProfileComplete(profile) {
  return Boolean(
    profile?.first_name?.trim() &&
      profile?.surname?.trim() &&
      profile?.date_of_birth &&
      GENDER_OPTIONS.includes(profile?.gender)
  );
}

export default function AuthGate({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);

  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [profile, setProfile] = useState(null);
  const [draft, setDraft] = useState(EMPTY_PROFILE);
  const [editingProfile, setEditingProfile] = useState(false);
  const [selectedAvatar, setSelectedAvatar] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [signedAvatarUrl, setSignedAvatarUrl] = useState("");

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const user = session?.user || null;
  const verified = isVerifiedUser(user);
  const complete = isProfileComplete(profile);

  const googleAvatar = useMemo(() => getGoogleAvatar(user), [user]);

  useEffect(() => {
    let mounted = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (mounted) {
        setSession(newSession);
        setError("");
        setMessage("");
      }
    });

    supabase.auth
      .getSession()
      .then(({ data, error: sessionError }) => {
        if (!mounted) return;

        if (sessionError) setError(sessionError.message);
        setSession(data?.session ?? null);
        setLoading(false);
      })
      .catch((sessionError) => {
        if (!mounted) return;
        setError(sessionError.message || "Could not load your session.");
        setLoading(false);
      });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let mounted = true;

    async function loadProfile() {
      if (!user || !verified) {
        setProfile(null);
        setSignedAvatarUrl("");
        setProfileLoading(false);
        return;
      }

      setProfileLoading(true);
      setError("");

      try {
        const { data, error: profileError } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .maybeSingle();

        if (profileError) throw profileError;
        if (!mounted) return;

        setProfile(data || null);

        const googleName = getGoogleName(user);

        setDraft({
          first_name: data?.first_name || googleName.first_name,
          surname: data?.surname || googleName.surname,
          date_of_birth: data?.date_of_birth || "",
          gender: data?.gender || "",
          avatar_path: data?.avatar_path || null,
        });

        setEditingProfile(!isProfileComplete(data));

        if (data?.avatar_path) {
          const { data: signedData, error: signedError } =
            await supabase.storage
              .from("avatars")
              .createSignedUrl(data.avatar_path, 60 * 60);

          if (!signedError && mounted) {
            setSignedAvatarUrl(signedData?.signedUrl || "");
          } else if (mounted) {
            setSignedAvatarUrl("");
          }
        } else {
          setSignedAvatarUrl("");
        }
      } catch (loadError) {
        if (mounted) {
          setError(
            loadError.message ||
              "We could not load your profile. Please refresh the page."
          );
        }
      } finally {
        if (mounted) setProfileLoading(false);
      }
    }

    loadProfile();

    return () => {
      mounted = false;
    };
  }, [user?.id, verified]);

  useEffect(() => {
    if (!selectedAvatar) {
      setAvatarPreview("");
      return undefined;
    }

    const previewUrl = URL.createObjectURL(selectedAvatar);
    setAvatarPreview(previewUrl);

    return () => URL.revokeObjectURL(previewUrl);
  }, [selectedAvatar]);

  const handleAuthSubmit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");

    try {
      if (mode === "register") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: window.location.origin,
          },
        });

        if (signUpError) throw signUpError;

        if (data.session && isVerifiedUser(data.user)) {
          setMessage("Your account has been created. Complete your profile to continue.");
        } else {
          setMessage(
            "Your account has been created. Check your email and click the confirmation link before signing in."
          );
          setMode("login");
        }
      } else {
        const { error: signInError } =
          await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          });

        if (signInError) throw signInError;
      }
    } catch (authError) {
      setError(authError.message || "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setBusy(true);
    setError("");
    setMessage("");

    try {
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: window.location.origin,
          queryParams: {
            access_type: "offline",
            prompt: "select_account",
          },
        },
      });

      if (oauthError) throw oauthError;
    } catch (oauthError) {
      setError(oauthError.message || "Google sign-in could not be started.");
      setBusy(false);
    }
  };

  const handleResendVerification = async () => {
    if (!user?.email) return;

    setBusy(true);
    setError("");
    setMessage("");

    try {
      const { error: resendError } = await supabase.auth.resend({
        type: "signup",
        email: user.email,
        options: {
          emailRedirectTo: window.location.origin,
        },
      });

      if (resendError) throw resendError;
      setMessage("A new confirmation email has been sent. Check your inbox.");
    } catch (resendError) {
      setError(resendError.message || "Could not resend the confirmation email.");
    } finally {
      setBusy(false);
    }
  };

  const handleProfileSave = async (event) => {
    event.preventDefault();
    if (!user) return;

    setBusy(true);
    setError("");
    setMessage("");

    try {
      const firstName = draft.first_name.trim();
      const surname = draft.surname.trim();

      if (!firstName || !surname || !draft.date_of_birth || !draft.gender) {
        throw new Error("Please complete every required profile field.");
      }

      if (!GENDER_OPTIONS.includes(draft.gender)) {
        throw new Error("Please select one of the available gender options.");
      }

      let avatarPath = profile?.avatar_path || null;

      if (selectedAvatar) {
        const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

        if (!allowedTypes.includes(selectedAvatar.type)) {
          throw new Error("Please upload a JPG, PNG or WEBP image.");
        }

        if (selectedAvatar.size > 5 * 1024 * 1024) {
          throw new Error("Your profile picture must be 5 MB or smaller.");
        }

        const extension = selectedAvatar.name.split(".").pop()?.toLowerCase() || "jpg";
        const safeExtension = ["jpg", "jpeg", "png", "webp"].includes(extension)
          ? extension
          : "jpg";

        avatarPath = `${user.id}/${crypto.randomUUID()}.${safeExtension}`;

        const { error: uploadError } = await supabase.storage
          .from("avatars")
          .upload(avatarPath, selectedAvatar, {
            contentType: selectedAvatar.type,
            cacheControl: "3600",
            upsert: false,
          });

        if (uploadError) throw uploadError;
      }

      const profileToSave = {
        id: user.id,
        first_name: firstName,
        surname,
        date_of_birth: draft.date_of_birth,
        gender: draft.gender,
        avatar_path: avatarPath,
        updated_at: new Date().toISOString(),
      };

      const { data: savedProfile, error: saveError } = await supabase
        .from("profiles")
        .upsert(profileToSave, { onConflict: "id" })
        .select()
        .single();

      if (saveError) throw saveError;

      setProfile(savedProfile);
      setDraft({
        first_name: savedProfile.first_name,
        surname: savedProfile.surname,
        date_of_birth: savedProfile.date_of_birth,
        gender: savedProfile.gender,
        avatar_path: savedProfile.avatar_path,
      });

      setSelectedAvatar(null);

      if (savedProfile.avatar_path) {
        const { data: signedData } = await supabase.storage
          .from("avatars")
          .createSignedUrl(savedProfile.avatar_path, 60 * 60);

        setSignedAvatarUrl(signedData?.signedUrl || "");
      } else {
        setSignedAvatarUrl("");
      }

      setEditingProfile(false);
      setMessage("Your profile has been saved.");
    } catch (saveError) {
      setError(saveError.message || "Your profile could not be saved.");
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    setBusy(true);
    setError("");
    setMessage("");

    const { error: signOutError } = await supabase.auth.signOut();

    if (signOutError) setError(signOutError.message);
    setBusy(false);
  };

  const updateDraft = (field, value) => {
    setDraft((current) => ({ ...current, [field]: value }));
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

          <button
            className="auth-google"
            type="button"
            onClick={handleGoogleSignIn}
            disabled={busy}
          >
            <span className="google-mark">G</span>
            Continue with Google
          </button>

          <div className="auth-divider"><span>OR</span></div>

          <form className="auth-form" onSubmit={handleAuthSubmit}>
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
                autoComplete={mode === "login" ? "current-password" : "new-password"}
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
            <ShieldCheck size={13} />
            Your calculations are private to your account.
          </p>
        </section>
      </main>
    );
  }

  if (!verified) {
    return (
      <main className="auth-screen">
        <section className="auth-card auth-status-card">
          <div className="auth-logo"><Mail size={27} /></div>
          <span className="auth-eyebrow">EMAIL VERIFICATION</span>
          <h2>Verify your email.</h2>
          <p className="auth-status-copy">
            Please confirm your email address before entering RepayPeek.
          </p>
          <div className="auth-email-display">{user?.email}</div>

          {error && <div className="auth-error">{error}</div>}
          {message && <div className="auth-message">{message}</div>}

          <button
            className="auth-submit"
            type="button"
            onClick={handleResendVerification}
            disabled={busy}
          >
            {busy ? "Sending..." : "Resend confirmation email"}
          </button>

          <button className="auth-secondary" type="button" onClick={handleLogout}>
            <LogOut size={16} /> Sign out
          </button>
        </section>
      </main>
    );
  }

  if (profileLoading) {
    return (
      <div className="auth-loading">
        <ScanSearch size={30} />
        <p>Loading your profile...</p>
      </div>
    );
  }

  if (!complete || editingProfile) {
    const avatarSource = avatarPreview || signedAvatarUrl || googleAvatar;

    return (
      <main className="auth-screen auth-profile-screen">
        <section className="auth-card auth-profile-card">
          <div className="auth-brand">
            <div className="auth-logo"><ScanSearch size={27} /></div>
            <div>
              <h1>Repay<span>Peek</span></h1>
              <p>PEEK BEFORE YOU PAY</p>
            </div>
          </div>

          <div className="auth-heading">
            <span className="auth-eyebrow">
              {complete ? "ACCOUNT SETTINGS" : "ONE LAST STEP"}
            </span>
            <h2>{complete ? "Your profile." : "Complete your profile."}</h2>
            <p>
              {complete
                ? "Update your details and profile picture."
                : "Add a few details before entering your financial workspace."}
            </p>
          </div>

          {complete && (
            <button
              className="auth-back-button"
              type="button"
              onClick={() => {
                setEditingProfile(false);
                setError("");
                setMessage("");
                setSelectedAvatar(null);
              }}
            >
              <ChevronLeft size={16} /> Back to RepayPeek
            </button>
          )}

          <form className="auth-form profile-form" onSubmit={handleProfileSave}>
            <div className="avatar-picker">
              <div className="avatar-preview">
                {avatarSource ? (
                  <img src={avatarSource} alt="Profile preview" />
                ) : (
                  <UserRound size={34} />
                )}
              </div>
              <label className="avatar-upload-button">
                <Camera size={15} />
                {selectedAvatar ? "Change picture" : "Upload picture"}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(event) =>
                    setSelectedAvatar(event.target.files?.[0] || null)
                  }
                />
              </label>
              <span className="avatar-hint">JPG, PNG or WEBP · Maximum 5 MB</span>
            </div>

            <label htmlFor="profile-first-name">FIRST NAME</label>
            <div className="auth-input-wrap">
              <UserRound size={18} />
              <input
                id="profile-first-name"
                type="text"
                placeholder="First name"
                value={draft.first_name}
                onChange={(event) => updateDraft("first_name", event.target.value)}
                autoComplete="given-name"
                maxLength={80}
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
                value={draft.surname}
                onChange={(event) => updateDraft("surname", event.target.value)}
                autoComplete="family-name"
                maxLength={80}
                required
              />
            </div>

            <label htmlFor="profile-dob">DATE OF BIRTH</label>
            <div className="auth-input-wrap">
              <CalendarDays size={18} />
              <input
                id="profile-dob"
                type="date"
                value={draft.date_of_birth}
                onChange={(event) => updateDraft("date_of_birth", event.target.value)}
                autoComplete="bday"
                required
              />
            </div>

            <label htmlFor="profile-gender">GENDER</label>
            <div className="auth-input-wrap">
              <UserRound size={18} />
              <select
                id="profile-gender"
                value={draft.gender}
                onChange={(event) => updateDraft("gender", event.target.value)}
                required
              >
                <option value="">Select an option</option>
                {GENDER_OPTIONS.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </div>

            {error && <div className="auth-error">{error}</div>}
            {message && <div className="auth-message">{message}</div>}

            <button className="auth-submit" type="submit" disabled={busy}>
              {busy ? "Saving profile..." : "Save profile and continue"}
            </button>
          </form>

          <p className="auth-footnote">
            <ShieldCheck size={13} />
            Your profile details are only accessible to your account.
          </p>
        </section>
      </main>
    );
  }

  const accountAvatar = signedAvatarUrl || googleAvatar;

  return (
    <div className="authenticated-app">
      <div className="account-bar">
        <div className="account-info">
          <span className="account-status" />
          {accountAvatar ? (
            <img className="account-avatar" src={accountAvatar} alt="" />
          ) : (
            <span className="account-avatar account-avatar-fallback">
              {profile.first_name?.charAt(0)?.toUpperCase() || "R"}
            </span>
          )}
          <span className="account-user-label">
            Signed in as <strong>{profile.first_name} {profile.surname}</strong>
            <span className="account-email">{user.email}</span>
          </span>
        </div>

        <div className="account-actions">
          <button
            className="account-edit-button"
            type="button"
            onClick={() => {
              setEditingProfile(true);
              setError("");
              setMessage("");
            }}
          >
            <UserRound size={15} /> Profile
          </button>
          <button
            className="logout-button"
            type="button"
            onClick={handleLogout}
            disabled={busy}
          >
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </div>

      {error && <div className="account-error">{error}</div>}
      {message && <div className="account-message">{message}</div>}

      {children}
    </div>
  );
}
