import type { useSignIn, useSignUp } from "@clerk/nextjs";
import { isClerkAPIResponseError } from "@clerk/nextjs/errors";
import { dashboardPath } from "@/lib/routes";

export type Mode = "login" | "signup" | "reset";
type SignIn = NonNullable<ReturnType<typeof useSignIn>["signIn"]>;
type SignUp = NonNullable<ReturnType<typeof useSignUp>["signUp"]>;

type Factor =
  | { strategy: "email_code"; emailAddressId: string; safeIdentifier: string }
  | { strategy: "phone_code"; phoneNumberId: string; safeIdentifier: string }
  | { strategy: "totp" | "backup_code" };

// Clerk v6's types predate email codes for Device Trust challenges.
type DeviceVerification = {
  supportedSecondFactors: Factor[] | null;
  prepareSecondFactor(options: {
    strategy: "email_code";
    emailAddressId: string;
  }): Promise<SignIn>;
  attemptSecondFactor(options: {
    strategy: "email_code";
    code: string;
  }): Promise<SignIn>;
};

export type Step =
  | { type: "entry" }
  | { type: "verify-signup" | "verify-login" | "reset-code"; email: string }
  | { type: "second-factor"; factor: Factor }
  | { type: "new-password" }
  | { type: "complete"; session: string };

export function authError(error: unknown): string {
  if (isClerkAPIResponseError(error)) {
    const first = error.errors[0];
    if (
      [
        "form_identifier_not_found",
        "form_password_incorrect",
        "form_password_or_identifier_incorrect",
      ].includes(first?.code)
    ) {
      return "The email or password is incorrect. Try again.";
    }
    return (
      first?.longMessage ||
      first?.message ||
      "Check your details and try again."
    );
  }
  return error instanceof FlowError
    ? error.message
    : "Something went wrong. Check your connection and try again.";
}

class FlowError extends Error {}

export function dashboardDestination() {
  const requested = new URLSearchParams(window.location.search).get(
    "redirect_url",
  );
  if (requested) {
    try {
      const url = new URL(requested, window.location.origin);
      if (
        url.origin === window.location.origin &&
        url.pathname === dashboardPath
      ) {
        return dashboardPath + url.search + url.hash;
      }
    } catch {
      // Ignore malformed return URLs.
    }
  }
  return dashboardPath;
}

export async function signupStep(signUp: SignUp): Promise<Step> {
  if (signUp.status === "complete" && signUp.createdSessionId) {
    return { type: "complete", session: signUp.createdSessionId };
  }
  if (
    signUp.emailAddress &&
    signUp.unverifiedFields.includes("email_address")
  ) {
    await signUp.prepareEmailAddressVerification({ strategy: "email_code" });
    return { type: "verify-signup", email: signUp.emailAddress };
  }
  throw new FlowError(
    "We couldn’t finish creating your account. Start again with your email and password.",
  );
}

async function prepareFactor(signIn: SignIn, factor: Factor) {
  if (factor.strategy === "phone_code") {
    await signIn.prepareSecondFactor({
      strategy: "phone_code",
      phoneNumberId: factor.phoneNumberId,
    });
  } else if (factor.strategy === "email_code") {
    await (signIn as SignIn & DeviceVerification).prepareSecondFactor({
      strategy: "email_code",
      emailAddressId: factor.emailAddressId,
    });
  }
}

export async function loginStep(signIn: SignIn): Promise<Step> {
  const status: string | null = signIn.status;
  if (status === "complete" && signIn.createdSessionId) {
    return { type: "complete", session: signIn.createdSessionId };
  }
  if (status === "needs_new_password") return { type: "new-password" };
  if (status === "needs_second_factor" || status === "needs_client_trust") {
    const factors: Factor[] = signIn.supportedSecondFactors ?? [];
    const factor =
      factors.find((f) => f.strategy === "totp") ??
      factors.find(
        (f) => f.strategy === "email_code" || f.strategy === "phone_code",
      ) ??
      factors.find((f) => f.strategy === "backup_code");
    if (factor) {
      await prepareFactor(signIn, factor);
      return { type: "second-factor", factor };
    }
  }
  if (status === "needs_first_factor") {
    const email = signIn.supportedFirstFactors?.find(
      (f) => f.strategy === "email_code",
    );
    if (email) {
      await signIn.prepareFirstFactor({
        strategy: "email_code",
        emailAddressId: email.emailAddressId,
      });
      return { type: "verify-login", email: email.safeIdentifier };
    }
  }
  throw new FlowError(
    "This sign-in method isn’t available. Try another way to log in.",
  );
}

export async function resendCode(step: Step, signIn: SignIn, signUp: SignUp) {
  switch (step.type) {
    case "verify-signup":
      await signUp.prepareEmailAddressVerification({ strategy: "email_code" });
      break;
    case "verify-login":
      await loginStep(signIn);
      break;
    case "reset-code":
      await signIn.create({
        strategy: "reset_password_email_code",
        identifier: step.email,
      });
      break;
    case "second-factor":
      await prepareFactor(signIn, step.factor);
      break;
  }
}

export async function submitAuth(
  signIn: SignIn,
  signUp: SignUp,
  mode: Mode,
  step: Step,
  form: FormData,
): Promise<Step> {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const code = String(form.get("code") ?? "").trim();

  switch (step.type) {
    case "entry":
      if (mode === "signup") {
        return signupStep(
          await signUp.create({ emailAddress: email, password }),
        );
      }
      if (mode === "reset") {
        await signIn.create({
          strategy: "reset_password_email_code",
          identifier: email,
        });
        return { type: "reset-code", email };
      }
      return loginStep(
        await signIn.create(
          form.has("password")
            ? { identifier: email, password, strategy: "password" }
            : { identifier: email },
        ),
      );
    case "verify-signup":
      return signupStep(await signUp.attemptEmailAddressVerification({ code }));
    case "verify-login":
      return loginStep(
        await signIn.attemptFirstFactor({ strategy: "email_code", code }),
      );
    case "reset-code":
      return loginStep(
        await signIn.attemptFirstFactor({
          strategy: "reset_password_email_code",
          code,
          password,
        }),
      );
    case "new-password":
      return loginStep(await signIn.resetPassword({ password }));
    case "second-factor": {
      const { strategy } = step.factor;
      const result =
        strategy === "email_code"
          ? await (signIn as SignIn & DeviceVerification).attemptSecondFactor({
              strategy,
              code,
            })
          : await signIn.attemptSecondFactor({ strategy, code });
      return loginStep(result);
    }
    case "complete":
      return step;
  }
}
