"use client";

import { ArrowRight, Eye, EyeOff, Loader2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authRoutes, forgotPasswordPath } from "@/lib/routes";
import type { Mode, Step } from "./flow";
import { useAuthFlow } from "./use-auth-flow";

function PasswordField({ login }: { login: boolean }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor="password">{login ? "Password" : "New password"}</Label>
        {login && (
          <Link
            href={forgotPasswordPath}
            className="text-[13px] text-muted-foreground hover:underline"
          >
            Forgot password?
          </Link>
        )}
      </div>
      <div className="relative">
        <Input
          id="password"
          name="password"
          required
          type={visible ? "text" : "password"}
          autoComplete={login ? "current-password" : "new-password"}
          placeholder={login ? "Enter your password" : "Choose a password"}
          className="pr-11 text-base sm:text-sm"
        />
        <button
          type="button"
          className="absolute inset-y-0 right-0 grid w-10 place-items-center text-muted-foreground hover:text-foreground"
          onClick={() => setVisible(!visible)}
          aria-label={visible ? "Hide password" : "Show password"}
        >
          {visible ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="currentColor"
    >
      <path d="M22.5 12.2c0-.8-.06-1.45-.2-2.2H12v4.2h5.9c-.27 1.42-1.08 2.63-2.33 3.44A6.7 6.7 0 0 1 12 18.7a6.7 6.7 0 1 1 4.65-11.54l3.1-3.06A11 11 0 1 0 12 23c6.2 0 10.5-4.4 10.5-10.8Z" />
    </svg>
  );
}

function instructions(step: Step) {
  if ("email" in step) return `Enter the code sent to ${step.email}.`;
  if (step.type === "second-factor") {
    if ("safeIdentifier" in step.factor)
      return `Enter the code sent to ${step.factor.safeIdentifier}.`;
    return step.factor.strategy === "totp"
      ? "Enter the code from your authenticator app."
      : "Enter a backup code.";
  }
}

const titles = {
  login: "Log in",
  signup: "Create your account",
  reset: "Reset password",
};

export function AuthForm({ mode }: { mode: Mode }) {
  const [email, setEmail] = useState("");
  const {
    step,
    codeLogin,
    error,
    busy,
    remaining,
    resent,
    submit,
    continueWithGoogle,
    resend,
    canUseBackup,
    chooseBackupCode,
    toggleMethod,
    startOver,
  } = useAuthFlow(mode);

  const entry = step.type === "entry";
  const signup = mode === "signup";
  const reset = mode === "reset";
  const newPassword =
    step.type === "new-password" || step.type === "reset-code";
  const needsCode = "email" in step || step.type === "second-factor";
  const backup =
    step.type === "second-factor" && step.factor.strategy === "backup_code";
  const canResend =
    "email" in step ||
    (step.type === "second-factor" && "safeIdentifier" in step.factor);
  const title = entry
    ? titles[mode]
    : newPassword
      ? "Set a new password"
      : "Verify your account";
  const description =
    entry && reset
      ? "Enter your account email to receive a reset code."
      : instructions(step);
  let submitLabel = signup ? "Create account" : "Log in";
  if (reset || codeLogin) submitLabel = "Send code";
  if (needsCode) submitLabel = "Verify code";
  if (newPassword) submitLabel = "Reset password";

  return (
    <section className="panel">
      <div className="p-5 sm:p-8">
        <h1 className="heading text-center">{title}</h1>
        {description && (
          <p className="mt-3 text-center text-sm text-muted-foreground wrap-anywhere">
            {description}
          </p>
        )}
        {entry && !reset && (
          <>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              className="mt-6 w-full border-input"
              onClick={continueWithGoogle}
            >
              <GoogleIcon /> Continue with Google
            </Button>
            <div className="stamp mt-5 flex items-center gap-3 text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
              or
            </div>
          </>
        )}

        <form
          key={step.type}
          className="mt-5 space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            submit(new FormData(event.currentTarget));
          }}
        >
          {entry && (
            <div className="space-y-2">
              <Label htmlFor="email">Email address</Label>
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                className="text-base sm:text-sm"
              />
            </div>
          )}
          {needsCode && (
            <div className="space-y-2">
              <Label htmlFor="code">
                {backup ? "Backup code" : "Verification code"}
              </Label>
              <Input
                id="code"
                name="code"
                autoFocus
                required
                autoComplete="one-time-code"
                inputMode={backup ? "text" : "numeric"}
                pattern={backup ? undefined : "[0-9]+"}
                className="text-center font-mono text-lg tracking-[.25em]"
              />
            </div>
          )}
          {((entry && !reset && !codeLogin) || newPassword) && (
            <PasswordField login={entry && !signup} />
          )}
          {signup && entry && <div id="clerk-captcha" className="empty:m-0" />}
          {error && (
            <Alert variant="destructive" className="text-sm">
              {error}
            </Alert>
          )}
          <Button disabled={busy} type="submit" className="w-full">
            {submitLabel}
            {busy ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <ArrowRight size={16} />
            )}
          </Button>
        </form>
        {mode === "login" && entry && (
          <Button
            className="mt-3 h-8 w-full text-[13px] text-charcoal"
            variant="link"
            disabled={busy}
            onClick={toggleMethod}
          >
            {codeLogin ? "Use a password instead" : "Use an email code instead"}
          </Button>
        )}
        {canResend && (
          <div className="mt-3 text-center">
            <Button
              variant="link"
              size="sm"
              disabled={busy || remaining > 0}
              onClick={resend}
            >
              Resend code{remaining > 0 ? ` in ${remaining}s` : ""}
            </Button>
            {resent && (
              <p role="status" className="text-sm text-muted-foreground">
                New code sent.
              </p>
            )}
          </div>
        )}
        {step.type === "second-factor" && !backup && canUseBackup && (
          <Button
            variant="link"
            className="mt-2 w-full"
            disabled={busy}
            onClick={chooseBackupCode}
          >
            Use a backup code
          </Button>
        )}
      </div>
      <div className="rounded-b-md border-t px-4 py-4 text-center text-sm text-muted-foreground">
        {!entry ? (
          <button
            disabled={busy}
            onClick={startOver}
            className="text-foreground hover:underline"
          >
            Start over
          </button>
        ) : (
          <>
            {!reset &&
              (signup
                ? "Already have an account? "
                : "Don’t have an account? ")}
            <Link
              className="text-foreground underline underline-offset-4"
              href={
                mode === "login" ? authRoutes.signUpUrl : authRoutes.signInUrl
              }
            >
              {reset ? "Back to login" : signup ? "Log in" : "Sign up"}
            </Link>
          </>
        )}
      </div>
    </section>
  );
}
