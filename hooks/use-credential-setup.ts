"use client";

import { useUser } from "@clerk/nextjs";
import { useState } from "react";
import { toast } from "sonner";
import { encryptVault } from "@/lib/crypto-client";
import { useVault } from "@/components/vault-provider";

interface UseCredentialSetupProps {
  onSetupComplete?: () => void;
}

export function useCredentialSetup({
  onSetupComplete,
}: UseCredentialSetupProps) {
  const { setVaultData, bucket } = useVault();
  const { user } = useUser();

  const [formData, setFormData] = useState({
    awsAccessKeyId: "",
    awsSecretAccessKey: "",
    awsRegion: bucket?.awsRegion ?? "ap-south-1",
    bucketName: bucket?.bucketName ?? "",
    email: user?.primaryEmailAddress?.emailAddress ?? "",
  });

  const [vaultPassword, setVaultPassword] = useState("");
  const [confirmVaultPassword, setConfirmVaultPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Validation
    if (vaultPassword !== confirmVaultPassword) {
      setError("Vault PINs do not match");
      setLoading(false);
      return;
    }

    if (vaultPassword.length !== 4) {
      setError("PIN must be exactly 4 digits");
      setLoading(false);
      return;
    }

    try {
      // 1. Client-Side Encryption (Zero Knowledge)
      const credentialsToEncrypt = {
        awsAccessKeyId: formData.awsAccessKeyId,
        awsSecretAccessKey: formData.awsSecretAccessKey,
      };

      const { blob: encryptedBlob, salt: vaultSalt } = await encryptVault(
        credentialsToEncrypt,
        vaultPassword,
      );

      // 2. Send to Server (Server sees ONLY blob)
      const payload = {
        encryptedBlob,
        vaultSalt,
        awsRegion: formData.awsRegion,
        bucketName: formData.bucketName,
        email: formData.email,
      };

      const response = await fetch("/api/user/setup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Setup failed");
      }

      // Update context and unlock
      setVaultData(
        encryptedBlob,
        vaultSalt,
        {
          bucketName: formData.bucketName,
          awsRegion: formData.awsRegion,
        },
        {
          accessKeyId: formData.awsAccessKeyId,
          secretAccessKey: formData.awsSecretAccessKey,
        },
        vaultPassword,
      );

      onSetupComplete?.();
      toast.success("Credentials saved to your vault");

      // A CORS failure should not block browsing the bucket.
      try {
        const corsResponse = await fetch("/api/cors-setup", {
          method: "POST",
          headers: {
            "x-aws-access-key-id": formData.awsAccessKeyId,
            "x-aws-secret-access-key": formData.awsSecretAccessKey,
          },
        });

        if (!corsResponse.ok) throw new Error("CORS setup failed");
      } catch {
        toast.warning(
          "Couldn’t configure uploads. Retry CORS setup in bucket settings.",
        );
      }
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  return {
    formData,
    vaultPassword,
    confirmVaultPassword,
    loading,
    error,
    handleInputChange,
    setVaultPassword,
    setConfirmVaultPassword,
    handleSubmit,
  };
}
