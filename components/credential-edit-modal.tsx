"use client";

import CredentialSetup from "@/components/credential-setup";
import { Modal } from "@/components/ui/modal";

interface CredentialEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUpdateComplete: () => void;
}

export default function CredentialEditModal({
  isOpen,
  onClose,
  onUpdateComplete,
}: CredentialEditModalProps) {
  if (!isOpen) return null;

  return (
    <Modal title="Edit credentials" onClose={onClose} className="max-w-lg">
      <CredentialSetup editing onSetupComplete={onUpdateComplete} />
    </Modal>
  );
}
