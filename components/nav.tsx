"use client";

import { useState } from "react";
import { AccountMenu } from "@/components/account-menu";
import Link from "next/link";
import { authRoutes, dashboardPath } from "@/lib/routes";
import {
  Database,
  Globe,
  KeyRound,
  LockKeyhole,
  Loader2,
  Menu,
  Settings,
  Unplug,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Brand } from "@/components/brand";
import { AnimatedThemeToggler } from "@/components/ui/animated-theme-toggler";
import { Button } from "@/components/ui/button";
import { DropdownMenu } from "radix-ui";
import CredentialEditModal from "@/components/credential-edit-modal";
import DisconnectBucketModal from "@/components/disconnect-bucket-modal";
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
        <AnimatedThemeToggler />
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
  const { credentials, bucket, lockVault } = useVault();
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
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
      {credentials && bucket && (
        <div className="hidden min-w-0 items-center gap-3 sm:flex">
          <span
            className="mx-1 h-5 w-px rotate-[20deg] bg-input"
            aria-hidden="true"
          />
          <Database size={15} className="shrink-0 text-muted-foreground" />
          <span
            className="truncate text-sm font-[450]"
            title={bucket.bucketName}
          >
            {bucket.bucketName}
          </span>
        </div>
      )}
      <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
        <AnimatedThemeToggler />
        {credentials && (
          <>
            <Button
              variant="ghost"
              size="sm"
              className="px-2 text-charcoal"
              title="Lock vault"
              aria-label="Lock vault"
              onClick={lockVault}
            >
              <LockKeyhole size={16} />
              <span className="hidden sm:inline">Lock vault</span>
            </Button>
            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-9"
                  aria-label="Bucket settings"
                  title="Bucket settings"
                >
                  {corsLoading ? (
                    <Loader2 size={17} className="animate-spin" />
                  ) : (
                    <Settings size={17} />
                  )}
                </Button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  align="end"
                  sideOffset={10}
                  collisionPadding={12}
                  className="panel z-40 w-64 p-1.5 text-sm"
                >
                  <DropdownMenu.Label className="stamp truncate px-3 py-2 text-muted-foreground">
                    {bucket?.bucketName}
                  </DropdownMenu.Label>
                  <DropdownMenu.Item
                    className="flex cursor-pointer items-center gap-3 rounded-md px-3 py-2.5 outline-none data-[highlighted]:bg-muted"
                    onSelect={() => setIsEditModalOpen(true)}
                  >
                    <KeyRound size={16} />
                    Edit credentials
                  </DropdownMenu.Item>
                  <DropdownMenu.Item
                    className="flex cursor-pointer items-start gap-3 rounded-md px-3 py-2.5 outline-none data-[disabled]:opacity-50 data-[highlighted]:bg-muted"
                    disabled={corsLoading}
                    onSelect={handleCorsSetup}
                  >
                    <Globe size={16} className="mt-0.5 shrink-0" />
                    <span>
                      Set up CORS
                      <span className="mt-1 block text-xs text-muted-foreground">
                        Allow direct uploads and downloads from this browser.
                      </span>
                    </span>
                  </DropdownMenu.Item>
                  <DropdownMenu.Separator className="my-1 h-px bg-border" />
                  <DropdownMenu.Item
                    className="flex cursor-pointer items-center gap-3 rounded-md px-3 py-2.5 outline-none data-[highlighted]:bg-muted"
                    onSelect={() => setDisconnecting(true)}
                  >
                    <Unplug size={16} />
                    Disconnect bucket
                  </DropdownMenu.Item>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
            <span aria-hidden="true" className="mx-1 h-5 w-px bg-border" />
          </>
        )}
        <AccountMenu />
      </div>
      <CredentialEditModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onUpdateComplete={() => setIsEditModalOpen(false)}
      />
      {disconnecting && (
        <DisconnectBucketModal onClose={() => setDisconnecting(false)} />
      )}
    </>
  );
}

export default function NavBar({ landing = false }: { landing?: boolean }) {
  return (
    <header
      className={`sticky top-0 z-20 backdrop-blur-xl ${landing ? "bg-background/90" : "border-b bg-card/95"}`}
    >
      <nav
        className={`page-width flex h-16 items-center gap-2 ${landing ? "md:gap-10" : "sm:gap-4 [&>a]:shrink-0"}`}
      >
        <Brand href={landing ? "/" : dashboardPath} />
        {landing ? <LandingNav /> : <AccountNav />}
      </nav>
    </header>
  );
}
