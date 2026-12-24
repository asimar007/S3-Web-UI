"use client";

import { Dialog } from "radix-ui";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ModalProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  className?: string;
}

export function Modal({ title, onClose, children, className }: ModalProps) {
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 grid overflow-y-auto bg-foreground/20 p-4 dark:bg-black/60 backdrop-blur-sm">
          <Dialog.Content
            aria-describedby={undefined}
            className={cn("relative m-auto w-full max-w-md", className)}
          >
            <Dialog.Title className="sr-only">{title}</Dialog.Title>
            {children}
            <Dialog.Close asChild>
              <Button
                variant="ghost"
                size="icon"
                className="absolute top-5 right-4 size-9"
                aria-label="Close"
              >
                <X size={16} />
              </Button>
            </Dialog.Close>
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
