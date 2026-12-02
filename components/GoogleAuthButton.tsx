"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Capacitor } from "@capacitor/core";
import { SocialLogin } from "@capgo/capacitor-social-login";
import { post } from "@/lib/api";

type GoogleIntent = "signin" | "signup";
type GoogleRole = "learner" | "facilitator";
type CredentialResponse = { credential?: string };
type RenderButtonOptions = {
  theme?: "outline" | "filled_blue" | "filled_black";
  size?: "large" | "medium" | "small";
  text?: "signin_with" | "signup_with" | "continue_with" | "signin";
  shape?: "rectangular" | "pill" | "circle" | "square";
  width?: number;
  logo_alignment?: "left" | "center";
};

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (options: {
            client_id: string;
            callback: (response: CredentialResponse) => void;
            auto_select?: boolean;
            cancel_on_tap_outside?: boolean;
          }) => void;
          renderButton: (parent: HTMLElement, options: RenderButtonOptions) => void;
        };
      };
    };
  }
}

type Props = { intent: GoogleIntent; role?: GoogleRole };
const SCRIPT_URL = "https://accounts.google.com/gsi/client";
const dashboardRoutes: Record<string, string> = {
  admin: "/admin",
  facilitator: "/facilitator",
  learner: "/learner",
};

export default function GoogleAuthButton({ intent, role = "learner" }: Props) {
  const router = useRouter();
  const buttonRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isNative, setIsNative] = useState(false);
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim();

  // Shared: send the Google ID token to your backend (web + native)
  async function signInWithToken(idToken: string) {
    setError("");
    setLoading(true);
    try {
      const body: { idToken: string; intent: GoogleIntent; role?: GoogleRole } = {
        idToken,
        intent,
      };
      if (intent === "signup") body.role = role;

      const result = await post("/auth/google", body);
      const token = result?.token;
      const user = result?.user;
      if (!token || !user?.role) {
        throw new Error("Google authentication returned an incomplete account.");
      }
      const destination = dashboardRoutes[String(user.role).toLowerCase().trim()];
      if (!destination) throw new Error("Your account has an unsupported role.");

      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(user));
      router.replace(destination);
      router.refresh();
    } catch (authError: unknown) {
      setError(
        authError instanceof Error
          ? authError.message
          : "Google authentication failed. Please try again."
      );
      setLoading(false);
    }
  }

  // Native (Android app) login
  async function nativeLogin() {
    try {
      setError("");
      const res: any = await SocialLogin.login({ provider: "google", options: {} });
      const idToken = res?.result?.idToken;
      if (!idToken) {
        setError("Google did not return an identity token. Please try again.");
        return;
      }
      await signInWithToken(idToken);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Google sign-in was cancelled.");
    }
  }

  // Detect native app + initialize the native plugin
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    setIsNative(true);
    if (!clientId) {
      setError("Google sign-in is not configured.");
      return;
    }
    SocialLogin.initialize({ google: { webClientId: clientId } }).catch(() =>
      setError("Google sign-in could not start.")
    );
  }, [clientId]);

  // Web login (your original code, unchanged except it calls signInWithToken)
  useEffect(() => {
    if (Capacitor.isNativePlatform()) return;
    let cancelled = false;

    const renderButton = () => {
      if (cancelled || !buttonRef.current) return;
      if (!clientId) {
        setError("Google sign-in is not configured. Add NEXT_PUBLIC_GOOGLE_CLIENT_ID to the project-root .env.local file.");
        return;
      }
      if (!window.google?.accounts?.id) {
        setError("Google sign-in could not load. Check your internet connection and refresh.");
        return;
      }

      buttonRef.current.replaceChildren();
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async (response: CredentialResponse) => {
          if (!response.credential) {
            setError("Google did not return an identity token. Please try again.");
            return;
          }
          await signInWithToken(response.credential);
        },
        auto_select: false,
        cancel_on_tap_outside: true,
      });
      window.google.accounts.id.renderButton(buttonRef.current, {
        theme: "outline",
        size: "large",
        text: "continue_with",
        shape: "rectangular",
        width: 320,
        logo_alignment: "left",
      });
    };

    if (window.google?.accounts?.id) {
      renderButton();
      return () => { cancelled = true; };
    }

    let script = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT_URL}"]`);
    const onLoad = () => renderButton();
    const onError = () => {
      if (!cancelled) setError("Google sign-in could not load. Refresh the page and try again.");
    };
    if (!script) {
      script = document.createElement("script");
      script.src = SCRIPT_URL;
      script.async = true;
      script.defer = true;
      script.addEventListener("load", onLoad);
      script.addEventListener("error", onError);
      document.head.appendChild(script);
    } else {
      script.addEventListener("load", onLoad);
      script.addEventListener("error", onError);
      if (window.google?.accounts?.id) renderButton();
    }

    return () => {
      cancelled = true;
      script?.removeEventListener("load", onLoad);
      script?.removeEventListener("error", onError);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId, intent, role, router]);

  return (
    <div className="space-y-2">
      {isNative ? (
        <button
          type="button"
          onClick={nativeLogin}
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/20 bg-white py-3 font-semibold text-gray-800 disabled:opacity-60"
        >
          Continue with Google
        </button>
      ) : (
        <div className="flex min-h-11 justify-center"><div ref={buttonRef} /></div>
      )}
      {loading && <p className="text-center text-sm text-white/60">Connecting your Google account...</p>}
      {error && <p className="rounded-lg bg-red-500/15 px-3 py-2 text-center text-sm text-red-300">{error}</p>}
    </div>
  );
}