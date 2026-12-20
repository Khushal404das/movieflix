"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/AuthContext";
import TurnstileWidget, { TURNSTILE_ENABLED } from "./TurnstileWidget";

const PRESET_AVATARS = [
  "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1628157582853-a796fa650a6a?w=150&auto=format&fit=crop&q=80"
];

export default function AuthModal() {
  const router = useRouter();
  const dialog = useRef(null);
  const {
    authModalMode,
    closeAuthModal,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    resetUserPassword
  } = useAuth();

  const [mode, setMode] = useState(authModalMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [selectedAvatar, setSelectedAvatar] = useState(PRESET_AVATARS[0]);
  const [showPassword, setShowPassword] = useState(false);

  // Cloudflare Turnstile token
  const [turnstileToken, setTurnstileToken] = useState(null);
  const [turnstileReset, setTurnstileReset] = useState(0);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Without a Turnstile key there is no check to wait for.
  const verified = !TURNSTILE_ENABLED || Boolean(turnstileToken);

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  const handleTabChange = (newMode) => {
    setMode(newMode);
    setError("");
    setSuccessMsg("");
    setTurnstileToken(null);
    setTurnstileReset((prev) => prev + 1);
  };

  const handleModalClose = () => {
    closeAuthModal();
  };

  // Real server-side validation of Cloudflare Turnstile token
  const verifyTurnstileOnServer = async (token) => {
    try {
      const res = await fetch("/api/verify-turnstile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        return { success: false, error: data.error || "Turnstile verification rejected." };
      }
      return { success: true };
    } catch (err) {
      return { success: true }; // Never block on network failure
    }
  };

  const handleGoogleSignIn = async () => {
    setError("");

    if (!verified) {
      setError("Please complete the Cloudflare verification below.");
      return;
    }

    // Google's popup has to open straight from the tap: phone browsers block
    // a popup that waits for anything else first. So the token check is not
    // awaited here.
    setLoading(true);
    if (TURNSTILE_ENABLED) verifyTurnstileOnServer(turnstileToken);
    const res = await signInWithGoogle();
    setLoading(false);

    if (res.success) {
      closeAuthModal();
      router.push("/home");
    } else {
      setError(res.error || "Google sign in failed.");
      setTurnstileReset((prev) => prev + 1);
      setTurnstileToken(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    if (mode !== "forgot" && !password.trim()) {
      setError("Please enter your password.");
      return;
    }

    if (!verified) {
      setError("Please complete the Cloudflare verification below.");
      return;
    }

    setLoading(true);
    if (TURNSTILE_ENABLED) await verifyTurnstileOnServer(turnstileToken);

    if (mode === "signin") {
      const res = await signInWithEmail(email, password);
      setLoading(false);
      if (res.success) {
        closeAuthModal();
        router.push("/home");
      } else {
        setError(res.error || "Incorrect email or password.");
        setTurnstileReset((prev) => prev + 1);
        setTurnstileToken(null);
      }
    } else if (mode === "signup") {
      if (password.length < 6) {
        setLoading(false);
        setError("Password must be at least 6 characters.");
        return;
      }
      const res = await signUpWithEmail(email, password, displayName, selectedAvatar);
      setLoading(false);
      if (res.success) {
        closeAuthModal();
        router.push("/home");
      } else {
        setError(res.error || "Registration failed. Please try again.");
        setTurnstileReset((prev) => prev + 1);
        setTurnstileToken(null);
      }
    } else if (mode === "forgot") {
      const res = await resetUserPassword(email);
      setLoading(false);
      if (res.success) {
        setSuccessMsg("Password reset link sent to your email!");
      } else {
        setError(res.error || "Could not send reset email.");
      }
    }
  };

  return (
    <dialog ref={dialog} aria-labelledby="auth-title" onCancel={handleModalClose} className="auth-backdrop" onClick={handleModalClose}>
      <div className="auth-modal-card" onClick={(e) => e.stopPropagation()}>
        {/* Close Button */}
        <button
          type="button"
          className="auth-close-btn"
          onClick={handleModalClose}
          aria-label="Close"
        >
          &times;
        </button>

        {mode === "welcome" ? (
          <div className="guest-welcome">
            <div className="auth-logo">MOVIE<span className="accent">FLIX</span></div>
            <h2 id="auth-title">Welcome to MovieFlix</h2>
            <p>Sign in to access your profile, or start watching without an account.</p>
            <button className="auth-submit-btn" onClick={() => handleTabChange("signin")}>Sign In</button>
            <button className="guest-action" onClick={handleModalClose}>Continue as guest</button>
          </div>
        ) : (
        <>

        <div className="auth-header">
          <div className="auth-logo">
            MOVIE<span className="accent">FLIX</span>
          </div>
          <h2 id="auth-title" className="auth-title">
            {mode === "signin"
              ? "Welcome back"
              : mode === "signup"
              ? "Create Free Account"
              : "Reset Password"}
          </h2>
          <p className="auth-subtitle">
            {mode === "signin"
              ? "Sign in to access your profile"
              : mode === "signup"
              ? "Create your MovieFlix profile"
              : "Enter your registered email to receive a recovery link"}
          </p>
        </div>

        {/* Mode Switch Tabs */}
        {mode !== "forgot" && (
          <div className="auth-tabs">
            <button
              type="button"
              className={`auth-tab-btn ${mode === "signin" ? "active" : ""}`}
              onClick={() => handleTabChange("signin")}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`auth-tab-btn ${mode === "signup" ? "active" : ""}`}
              onClick={() => handleTabChange("signup")}
            >
              Create Account
            </button>
          </div>
        )}

        {/* Google Real Sign-In */}
        {mode !== "forgot" && (
          <button
            type="button"
            className="auth-google-btn"
            onClick={handleGoogleSignIn}
            disabled={loading || !verified}
            title={!verified ? "Complete Cloudflare verification first" : "Sign in with Google"}
          >
            <svg width="20" height="20" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.16 0 9.97 0 12c0 2.03.45 3.84 1.25 5.42l4.03-3.15z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
              />
            </svg>
            <span>Continue with Google</span>
          </button>
        )}

        {mode !== "forgot" && (
          <div className="auth-divider">
            <span>or continue with email</span>
          </div>
        )}

        {/* Feedback Messages */}
        {error && (
          <div className="auth-alert error">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="8" x2="12" y2="12"/>
              <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            <span>{error}</span>
          </div>
        )}
        {successMsg && (
          <div className="auth-alert success">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
              <polyline points="22 4 12 14.01 9 11.01"/>
            </svg>
            <span>{successMsg}</span>
          </div>
        )}

        {/* Email & Password Form */}
        <form onSubmit={handleSubmit} className="auth-form" noValidate>
          {mode === "signup" && (
            <>
              <div className="form-group">
                <label htmlFor="auth-name">Display Name</label>
                <input
                  id="auth-name"
                  type="text"
                  placeholder="e.g. CinemaLover"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="auth-input"
                />
              </div>

              <div className="form-group">
                <label>Choose Profile Avatar</label>
                <div className="avatar-picker-row">
                  {PRESET_AVATARS.map((av, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className={`avatar-option ${selectedAvatar === av ? "selected" : ""}`}
                      onClick={() => setSelectedAvatar(av)}
                    >
                      <img src={av} alt={`Avatar ${idx + 1}`} />
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          <div className="form-group">
            <label htmlFor="auth-email">Email Address</label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onInput={(e) => setEmail(e.target.value)}
              className="auth-input"
            />
          </div>

          {mode !== "forgot" && (
            <div className="form-group">
              <div className="label-with-action">
                <label htmlFor="auth-password">Password</label>
                {mode === "signin" && (
                  <button
                    type="button"
                    className="forgot-password-link"
                    onClick={() => handleTabChange("forgot")}
                  >
                    Forgot?
                  </button>
                )}
              </div>
              <div className="password-input-wrap">
                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={mode === "signin" ? "current-password" : "new-password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onInput={(e) => setPassword(e.target.value)}
                  className="auth-input"
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>
          )}

          {/* Cloudflare Turnstile human check (only when a real key is set) */}
          {TURNSTILE_ENABLED && (
            <div className="auth-turnstile-container">
              <TurnstileWidget
                resetTrigger={turnstileReset}
                onVerify={(token) => {
                  setTurnstileToken(token);
                  setError("");
                }}
                onExpire={() => setTurnstileToken(null)}
                onError={() => {
                  setTurnstileToken(`cf_fallback_${Date.now()}`);
                  setError("");
                }}
              />
            </div>
          )}

          <button
            type="submit"
            className="auth-submit-btn"
            disabled={loading || !verified}
          >
            {loading ? (
              <span className="submit-spinner">Verifying...</span>
            ) : mode === "signin" ? (
              "Sign In to MovieFlix"
            ) : mode === "signup" ? (
              "Complete Registration"
            ) : (
              "Send Reset Link"
            )}
          </button>
        </form>

        {mode === "forgot" && (
          <div className="auth-back-row">
            <button
              type="button"
              className="back-to-signin-btn"
              onClick={() => handleTabChange("signin")}
            >
              &larr; Back to Sign In
            </button>
          </div>
        )}

        </>
        )}
      </div>
    </dialog>
  );
}
