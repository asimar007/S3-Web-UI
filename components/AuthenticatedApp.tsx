"use client";

import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import FileExplorer from "@/components/file-explorer/FileExplorer";
import CredentialSetup from "@/components/credential-setup";
import { Artwork } from "@/components/file-explorer/dashboard/Artwork";
import { useVault } from "@/components/vault-provider";

export default function AuthenticatedApp() {
  const {
    hasCredentials,
    isLoading,
    isLocked,
    bucket,
    loadFailed,
    retryLoad,
  } = useVault();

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

  if (loadFailed) {
    return (
      <main className="page-width py-8 sm:py-12">
        <Alert variant="destructive">
          <AlertDescription className="flex flex-col items-start gap-3">
            <span>
              We couldn’t load your vault. Your saved keys haven’t changed.
            </span>
            <Button variant="outline" size="sm" onClick={retryLoad}>
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      </main>
    );
  }

  if (isLocked) return null;

  if (!hasCredentials) {
    return (
      <main className="page-width grid min-h-[calc(100svh-65px)] place-content-center items-center gap-6 py-8 sm:py-12 lg:grid-cols-[360px_minmax(0,512px)] lg:gap-20">
        <section className="max-w-lg lg:pb-10">
          <div className="mb-9 hidden lg:block">
            <Artwork />
          </div>
          <h1 className="text-[clamp(34px,3vw,42px)] leading-[1.1] font-[450] tracking-[-.055em]">
            Connect your bucket
          </h1>
          <p className="mt-4 max-w-sm text-[15px] leading-6 text-muted-foreground">
            Enter the access keys, region, and name of an existing S3 bucket.
            Your files stay in your AWS account.
          </p>
          <p className="mt-4 max-w-sm border-t pt-4 text-sm leading-6 text-muted-foreground">
            S3 Buddy will try to configure CORS for browser uploads. You can
            retry from bucket settings.
          </p>
        </section>
        <CredentialSetup />
      </main>
    );
  }

  return (
    <main className="page-width py-8 sm:py-12">
      <FileExplorer key={bucket?.bucketName} />
    </main>
  );
}
