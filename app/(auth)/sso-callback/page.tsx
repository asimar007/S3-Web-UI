"use client";

import { useClerk } from "@clerk/nextjs";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { authRoutes, dashboardPath } from "@/lib/routes";
import { authError } from "../flow";

export default function GoogleCallback() {
  const clerk = useClerk();
  const started = useRef(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const login = `${authRoutes.signInUrl}/continue`;
    const signup = `${authRoutes.signUpUrl}/continue`;
    clerk
      .handleRedirectCallback({
        ...authRoutes,
        signInFallbackRedirectUrl: dashboardPath,
        signUpFallbackRedirectUrl: dashboardPath,
        firstFactorUrl: login,
        secondFactorUrl: login,
        resetPasswordUrl: login,
        continueSignUpUrl: signup,
        verifyEmailAddressUrl: signup,
      })
      .catch((err) => setError(authError(err)));
  }, [clerk]);

  return (
    <div className="panel p-8 text-center text-sm">
      {error ? (
        <div role="alert" className="space-y-4">
          <p>{error}</p>
          <Link className="underline" href={authRoutes.signInUrl}>
            Back to login
          </Link>
        </div>
      ) : (
        <p role="status" className="flex items-center justify-center gap-2">
          <Loader2 className="size-4 animate-spin" /> Finishing Google sign-in…
        </p>
      )}
    </div>
  );
}
