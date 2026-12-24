"use client";

import { useClerk, useUser } from "@clerk/nextjs";
import { ArrowUpRight, Loader2, LogOut, UserRound } from "lucide-react";
import { Avatar, DropdownMenu } from "radix-ui";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

function useLogout() {
  const { signOut } = useClerk();
  const [pending, setPending] = useState(false);

  async function logout() {
    if (pending) return;
    setPending(true);
    try {
      sessionStorage.removeItem("vault_password");
    } catch {
      // Browsers can block storage. The Clerk session still needs to end.
    }
    try {
      await signOut({ redirectUrl: "/" });
    } catch {
      toast.error("Couldn’t log out. Please try again.");
      setPending(false);
    }
  }

  return { logout, pending };
}

export function VaultLogout() {
  const { pending, logout } = useLogout();

  return (
    <Button
      type="button"
      variant="link"
      size="sm"
      disabled={pending}
      onClick={logout}
      className="mt-3"
    >
      {pending ? (
        <Loader2 size={15} className="animate-spin" />
      ) : (
        <LogOut size={15} />
      )}
      {pending ? "Logging out…" : "Log out"}
    </Button>
  );
}

const itemClass =
  "flex cursor-pointer items-center gap-3 rounded-md px-3 py-2.5 text-sm outline-none data-[highlighted]:bg-muted";

export function AccountMenu() {
  const { user } = useUser();
  const { redirectToUserProfile } = useClerk();
  const { pending, logout } = useLogout();
  const email = user?.primaryEmailAddress?.emailAddress;
  const name = user?.fullName || user?.username || email?.split("@")[0];

  if (!user) return <div className="size-9" />;

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label="Account menu"
          disabled={pending}
          className="ml-1 rounded-full focus-visible:ring-2 focus-visible:ring-offset-2"
        >
          <Avatar.Root className="flex size-9 items-center justify-center overflow-hidden rounded-full border bg-card">
            {pending ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <>
                {user.hasImage && (
                  <Avatar.Image
                    className="size-full object-cover grayscale"
                    src={user.imageUrl}
                    alt=""
                  />
                )}
                <Avatar.Fallback className="font-mono text-sm uppercase">
                  {name?.[0] || <UserRound size={16} />}
                </Avatar.Fallback>
              </>
            )}
          </Avatar.Root>
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={10}
          collisionPadding={16}
          className="panel z-50 w-64 max-w-[calc(100vw-32px)] p-1.5"
        >
          <DropdownMenu.Label className="px-3 py-2">
            <span className="block truncate text-sm font-medium">
              {name || "My account"}
            </span>
            <span
              className="block truncate text-[13px] text-muted-foreground"
              title={email}
            >
              {email}
            </span>
          </DropdownMenu.Label>
          <DropdownMenu.Separator className="my-1 h-px bg-border" />
          <DropdownMenu.Item
            className={itemClass}
            onSelect={() => {
              redirectToUserProfile().catch(() =>
                toast.error("Couldn’t open account settings."),
              );
            }}
          >
            <UserRound size={16} /> Manage account{" "}
            <ArrowUpRight size={14} className="ml-auto" />
          </DropdownMenu.Item>
          <DropdownMenu.Item className={itemClass} onSelect={logout}>
            <LogOut size={16} /> Log out
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
