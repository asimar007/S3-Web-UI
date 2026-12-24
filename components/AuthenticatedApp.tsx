"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import FileExplorer from "@/components/file-explorer/FileExplorer";
import CredentialSetup from "@/components/credential-setup";
import { useVault } from "@/components/vault-provider";

export default function AuthenticatedApp() {
  const { hasCredentials, isLoading, isLocked } = useVault();
  const [setupComplete, setSetupComplete] = useState(false);

  if (isLoading) {
    return (
      <main
        className="stamp flex min-h-[calc(100svh-64px)] items-center justify-center gap-3"
        role="status"
      >
        <Loader2 className="size-4 animate-spin" /> Checking credentials
      </main>
    );
  }

  if (isLocked) return null;

  if (!hasCredentials && !setupComplete) {
    return (
      <main className="flex min-h-[calc(100svh-64px)] items-center justify-center p-5 sm:py-10">
        <CredentialSetup onSetupComplete={() => setSetupComplete(true)} />
      </main>
    );
  }

  return (
    <main className="page-width py-10 sm:py-16">
      <h1 className="mb-8 text-[clamp(40px,5vw,56px)] leading-none font-[450] tracking-[-.06em]">
        File explorer
      </h1>
      <FileExplorer />
    </main>
  );
}
