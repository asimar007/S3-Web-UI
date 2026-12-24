"use client";

import { useRef, useEffect, useState } from "react";
import { VaultLogout } from "@/components/account-menu";
import DisconnectBucketModal from "@/components/disconnect-bucket-modal";
import { Button } from "@/components/ui/button";
import { useVault } from "@/components/vault-provider";
import { Artwork } from "@/components/file-explorer/dashboard/Artwork";
import { cn } from "@/lib/utils";

export default function VaultUnlocker({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isLocked, isLoading } = useVault();
  return isLocked && !isLoading ? <UnlockForm /> : children;
}

function UnlockForm() {
  const { unlockVault, bucket } = useVault();
  const [password, setPassword] = useState("");
  const [error, setError] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (unlocking || password.length !== 4) return;
    setError(false);
    setUnlocking(true);
    if (!(await unlockVault(password))) {
      setError(true);
      // Clear PIN and refocus so user can retry immediately
      setPassword("");
      setTimeout(() => inputRef.current?.focus(), 50);
    }
    setUnlocking(false);
  };

  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-submit when all 4 digits are entered
  useEffect(() => {
    if (password.length === 4) {
      formRef.current?.requestSubmit();
    }
  }, [password]);

  return (
    <main className="grid min-h-svh p-5">
      <form
        className="panel m-auto w-full max-w-sm p-6 text-center sm:p-8"
        ref={formRef}
        onSubmit={handleUnlock}
      >
        <Artwork locked />
        <div className="my-4 truncate font-mono text-xs text-muted-foreground">
          {bucket?.bucketName}
        </div>
        <h1 className="heading">Unlock vault</h1>
        <p
          className="mt-2 text-sm text-muted-foreground"
          role="status"
          id="pin-status"
        >
          {error
            ? "Incorrect PIN. Try again."
            : unlocking
              ? "Decrypting…"
              : "Enter your four-digit PIN."}
        </p>
        <div
          className={cn(
            "relative my-7 flex justify-center gap-3",
            error && "motion-safe:animate-shake",
          )}
        >
          <input
            ref={inputRef}
            type="password"
            aria-label="Vault PIN"
            aria-describedby="pin-status"
            aria-invalid={error}
            inputMode="numeric"
            maxLength={4}
            value={password}
            onChange={(e) => {
              setError(false);
              setPassword(e.target.value.replace(/\D/g, "").slice(0, 4));
            }}
            autoFocus
            autoComplete="off"
            disabled={unlocking}
            className="absolute inset-0 z-10 h-full w-full cursor-text opacity-0"
          />
          {Array.from({ length: 4 }, (_, i) => {
            const active = i === password.length && !unlocking;
            return (
              <div
                key={i}
                aria-hidden="true"
                className={cn(
                  "flex h-14 w-14 items-center justify-center rounded-md border",
                  active
                    ? "border-foreground ring-2 ring-foreground/10"
                    : "bg-background",
                  unlocking && "opacity-50",
                )}
              >
                {i < password.length ? (
                  <div className="size-2.5 rounded-full bg-primary" />
                ) : active ? (
                  <div className="h-5 w-px bg-primary motion-safe:animate-[blink_1.1s_step-end_infinite]" />
                ) : null}
              </div>
            );
          })}
        </div>
        <p className="text-[13px] text-muted-foreground">
          Your PIN stays in this browser tab.
        </p>
        <div className="flex flex-wrap justify-center">
          <Button
            type="button"
            variant="link"
            size="sm"
            className="mt-3"
            onClick={() => setDisconnecting(true)}
          >
            Forgot PIN?
          </Button>
          <VaultLogout />
        </div>
      </form>
      {disconnecting && (
        <DisconnectBucketModal onClose={() => setDisconnecting(false)} />
      )}
    </main>
  );
}
