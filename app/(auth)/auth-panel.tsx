"use client";

import { ClerkFailed, ClerkLoaded, ClerkLoading } from "@clerk/nextjs";
import { Loader2 } from "lucide-react";
import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";

function LoadingForm() {
  return (
    <div
      role="status"
      className="panel stamp flex min-h-96 items-center justify-center gap-2 text-muted-foreground"
    >
      <Loader2 className="size-4 animate-spin" /> Loading…
    </div>
  );
}

export function AuthPanel({ children }: { children: React.ReactNode }) {
  // Clerk may already be loaded before React hydrates the server-rendered page.
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  if (!mounted) return <LoadingForm />;

  return (
    <>
      <ClerkLoading>
        <LoadingForm />
      </ClerkLoading>
      <ClerkFailed>
        <div role="alert" className="panel space-y-4 p-6 text-center text-sm">
          <p>
            We couldn’t load the account form. Check your connection and try
            again.
          </p>
          <Button onClick={() => window.location.reload()}>Try again</Button>
        </div>
      </ClerkFailed>
      <ClerkLoaded>{children}</ClerkLoaded>
    </>
  );
}
