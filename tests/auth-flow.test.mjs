import { expect, mock, test } from "bun:test";
import { loginStep, resendCode, submitAuth } from "../app/(auth)/flow";

const email = "person@example.com";
const password = "sample password";
const code = "012345";
const entry = { type: "entry" };
const success = { status: "complete", createdSessionId: "session_test" };
const complete = { type: "complete", session: success.createdSessionId };

function fields(values) {
  const form = new FormData();
  for (const [name, value] of Object.entries(values)) form.set(name, value);
  return form;
}

test("password login activates only a complete session", async () => {
  const signIn = { create: mock(async () => success) };
  expect(
    await submitAuth(signIn, {}, "login", entry, fields({ email, password })),
  ).toEqual(complete);
  expect(signIn.create).toHaveBeenCalledWith({
    strategy: "password",
    identifier: email,
    password,
  });
  await expect(
    loginStep({ status: "complete", createdSessionId: null }),
  ).rejects.toThrow();
});

test("signup sends and verifies an email code before activating a session", async () => {
  const signUp = {
    create: async () => signUp,
    status: "missing_requirements",
    emailAddress: email,
    unverifiedFields: ["email_address"],
    prepareEmailAddressVerification: mock(async () => signUp),
    attemptEmailAddressVerification: mock(async () => success),
  };
  const verify = await submitAuth(
    {},
    signUp,
    "signup",
    entry,
    fields({ email, password }),
  );
  expect(verify).toEqual({ type: "verify-signup", email });
  expect(signUp.prepareEmailAddressVerification).toHaveBeenCalledWith({
    strategy: "email_code",
  });
  await resendCode(verify, {}, signUp);
  expect(signUp.prepareEmailAddressVerification).toHaveBeenCalledTimes(2);
  expect(
    await submitAuth({}, signUp, "signup", verify, fields({ code })),
  ).toEqual(complete);
  expect(signUp.attemptEmailAddressVerification).toHaveBeenCalledWith({ code });
});

test("email login uses the factor returned by Clerk", async () => {
  const signIn = {
    create: async () => signIn,
    status: "needs_first_factor",
    supportedFirstFactors: [
      { strategy: "password" },
      { strategy: "email_code", emailAddressId: "id", safeIdentifier: email },
    ],
    prepareFirstFactor: mock(async () => signIn),
    attemptFirstFactor: mock(async () => success),
  };
  const verify = await submitAuth(
    signIn,
    {},
    "login",
    entry,
    fields({ email }),
  );
  expect(signIn.prepareFirstFactor).toHaveBeenCalledWith({
    strategy: "email_code",
    emailAddressId: "id",
  });
  expect(
    await submitAuth(signIn, {}, "login", verify, fields({ code })),
  ).toEqual(complete);
  expect(signIn.attemptFirstFactor).toHaveBeenCalledWith({
    strategy: "email_code",
    code,
  });
});

test("password reset requires a code and honors additional verification", async () => {
  const factor = { strategy: "totp" };
  const signIn = {
    create: mock(async () => signIn),
    attemptFirstFactor: mock(async () => ({
      status: "needs_second_factor",
      supportedSecondFactors: [factor],
    })),
    attemptSecondFactor: mock(async () => success),
  };
  const verify = await submitAuth(
    signIn,
    {},
    "reset",
    entry,
    fields({ email }),
  );
  expect(signIn.create).toHaveBeenCalledWith({
    strategy: "reset_password_email_code",
    identifier: email,
  });
  const second = await submitAuth(
    signIn,
    {},
    "reset",
    verify,
    fields({ code, password }),
  );
  expect(signIn.attemptFirstFactor).toHaveBeenCalledWith({
    strategy: "reset_password_email_code",
    code,
    password,
  });
  expect(second).toEqual({ type: "second-factor", factor });
  expect(
    await submitAuth(signIn, {}, "reset", second, fields({ code })),
  ).toEqual(complete);
  expect(signIn.attemptSecondFactor).toHaveBeenCalledWith({
    strategy: "totp",
    code,
  });
});

test("an unfamiliar browser can require an extra email code", async () => {
  const factor = {
    strategy: "email_code",
    emailAddressId: "id",
    safeIdentifier: email,
  };
  const signIn = {
    status: "needs_client_trust",
    supportedSecondFactors: [factor],
    prepareSecondFactor: mock(async () => signIn),
    attemptSecondFactor: mock(async () => success),
  };
  const second = await loginStep(signIn);
  expect(signIn.prepareSecondFactor).toHaveBeenCalledWith({
    strategy: "email_code",
    emailAddressId: "id",
  });
  expect(
    await submitAuth(signIn, {}, "login", second, fields({ code })),
  ).toEqual(complete);
  expect(signIn.attemptSecondFactor).toHaveBeenCalledWith({
    strategy: "email_code",
    code,
  });
});
