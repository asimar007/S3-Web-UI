"use client";

import { useClerk } from "@clerk/nextjs";
import { useSignIn, useSignUp } from "@clerk/nextjs/legacy";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { oauthCallbackPath } from "@/lib/routes";
import {
  authError,
  dashboardDestination,
  loginStep,
  resendCode,
  signupStep,
  submitAuth,
  type Mode,
  type Step,
} from "./flow";

const RESEND_DELAY = 30;

export function useAuthFlow(mode: Mode) {
  const { signIn } = useSignIn();
  const { signUp } = useSignUp();
  const { setActive } = useClerk();
  const path = usePathname();
  const resumed = useRef(false);
  const [step, setStep] = useState<Step>({ type: "entry" });
  const [codeLogin, setCodeLogin] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [remaining, setRemaining] = useState(0);
  const [resent, setResent] = useState(false);

  const run = useCallback(
    async (action: () => Promise<Step | void>) => {
      setError("");
      setResent(false);
      setBusy(true);
      try {
        const next = await action();
        if (next?.type === "complete") {
          await setActive({ session: next.session });
          window.location.replace(dashboardDestination());
          return;
        }
        if (next) {
          setStep(next);
          setRemaining(RESEND_DELAY);
        }
      } catch (err) {
        setError(authError(err));
      }
      setBusy(false);
    },
    [setActive],
  );

  // Resume an unfinished Google login if Clerk requires an additional check.
  useEffect(() => {
    if (!path.endsWith("/continue") || !signIn || !signUp || resumed.current)
      return;
    resumed.current = true;
    void run(() =>
      mode === "signup" ? signupStep(signUp) : loginStep(signIn),
    );
  }, [path, mode, signIn, signUp, run]);

  useEffect(() => {
    if (remaining <= 0) return;
    const timer = window.setTimeout(() => setRemaining(remaining - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [remaining]);

  function submit(form: FormData) {
    if (!signIn || !signUp || busy) return;
    void run(() => submitAuth(signIn, signUp, mode, step, form));
  }

  function continueWithGoogle() {
    const resource = mode === "signup" ? signUp : signIn;
    if (!resource || busy) return;
    void run(() =>
      resource.authenticateWithRedirect({
        strategy: "oauth_google",
        redirectUrl: oauthCallbackPath,
        redirectUrlComplete: dashboardDestination(),
      }),
    );
  }

  function resend() {
    if (!signIn || !signUp || remaining || busy) return;
    void run(async () => {
      await resendCode(step, signIn, signUp);
      setRemaining(RESEND_DELAY);
      setResent(true);
    });
  }

  function changeStep(next: Step) {
    setError("");
    setResent(false);
    setStep(next);
    setRemaining(0);
  }

  return {
    step,
    error,
    busy: busy || !signIn || !signUp,
    remaining,
    resent,
    codeLogin,
    submit,
    continueWithGoogle,
    resend,
    toggleMethod() {
      setCodeLogin(!codeLogin);
      setError("");
    },
    canUseBackup: signIn?.supportedSecondFactors?.some(
      (f) => f.strategy === "backup_code",
    ),
    chooseBackupCode() {
      changeStep({
        type: "second-factor",
        factor: { strategy: "backup_code" },
      });
    },
    startOver() {
      changeStep({ type: "entry" });
    },
  };
}
