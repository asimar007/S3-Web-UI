"use client";

import { useState } from "react";
import { UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { authRoutes, dashboardPath } from "@/lib/routes";
import { Globe, Loader2, Menu, Settings, X } from "lucide-react";
import { toast } from "sonner";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import CredentialEditModal from "@/components/credential-edit-modal";
import { useVault } from "@/components/vault-provider";

const sections = [
  ["Features", "#features-section"],
  ["How it works", "#how-it-works"],
  ["FAQ", "#faq"],
];

function LandingNav() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div
        id="site-sections"
        className={`${open ? "flex" : "hidden"} absolute inset-x-0 top-16 flex-col gap-5 border-b bg-background p-6 text-sm md:static md:flex md:flex-row md:gap-6 md:border-0 md:bg-transparent md:p-0`}
      >
        {sections.map(([name, href]) => (
          <a
            key={href}
            href={href}
            onClick={() => setOpen(false)}
            className="text-charcoal hover:text-foreground"
          >
            {name}
          </a>
        ))}
        <Button asChild className="sm:hidden" variant="outline">
          <Link href={authRoutes.signInUrl} onClick={() => setOpen(false)}>
            Log in
          </Link>
        </Button>
      </div>
      <div className="ml-auto flex items-center gap-2">
        <Button
          asChild
          variant="outline"
          size="sm"
          className="hidden sm:inline-flex"
        >
          <Link href={authRoutes.signInUrl}>Log in</Link>
        </Button>
        <Button asChild size="sm">
          <Link href={authRoutes.signUpUrl}>Sign up</Link>
        </Button>
        <Button
          size="icon"
          variant="ghost"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="site-sections"
          className="-mr-2 md:hidden"
          onClick={() => setOpen(!open)}
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </Button>
      </div>
    </>
  );
}

function AccountNav() {
  const { credentials } = useVault();
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [corsLoading, setCorsLoading] = useState(false);

  const handleCorsSetup = async () => {
    if (corsLoading || !credentials) return;

    setCorsLoading(true);

    try {
      const response = await fetch("/api/cors-setup", {
        method: "POST",
        headers: {
          "x-aws-access-key-id": credentials.accessKeyId,
          "x-aws-secret-access-key": credentials.secretAccessKey,
        },
      });

      const data = await response.json();

      if (response.ok) {
        toast.success("CORS configured successfully!");
      } else {
        toast.error(data.error || "CORS setup failed");
      }
    } catch (error) {
      console.error(error);
      toast.error("An error occurred during CORS setup");
    } finally {
      setCorsLoading(false);
    }
  };

  return (
    <>
      <div className="ml-auto flex items-center gap-2">
        {credentials && (
          <>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label="Set up CORS"
                    disabled={corsLoading}
                    onClick={handleCorsSetup}
                  >
                    {corsLoading ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Globe size={16} />
                    )}
                    <span className="hidden sm:inline">
                      {corsLoading ? "Setting up…" : "Set up CORS"}
                    </span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent className="max-w-60" side="bottom">
                  Allow your browser to upload and download files directly from
                  this bucket.
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <Button
              variant="outline"
              size="sm"
              aria-label="Edit credentials"
              onClick={() => setIsEditModalOpen(true)}
            >
              <Settings size={16} />
              <span className="hidden sm:inline">Edit credentials</span>
            </Button>
          </>
        )}
        <UserButton
          appearance={{ elements: { avatarBox: "size-8 grayscale" } }}
        />
      </div>
      <CredentialEditModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onUpdateComplete={() => setIsEditModalOpen(false)}
      />
    </>
  );
}

export default function NavBar({ landing = false }: { landing?: boolean }) {
  return (
    <header className="sticky top-0 z-20 bg-background/90 backdrop-blur-xl">
      <nav className="page-width flex h-16 items-center gap-2 md:gap-10">
        <Brand href={landing ? "/" : dashboardPath} />
        {landing ? <LandingNav /> : <AccountNav />}
      </nav>
    </header>
  );
}
