"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { decryptVault } from "@/lib/crypto-client";
import { deleteVault, fetchVault } from "@/lib/vault-api";
import type { BucketConfig } from "@/components/file-explorer/types";

interface AWSCredentials {
  accessKeyId: string;
  secretAccessKey: string;
}

function forgetPin() {
  try {
    sessionStorage.removeItem("vault_password");
  } catch {
    // Storage can be disabled, so there is nothing to forget.
  }
}

export function useVaultState() {
  const [credentials, setCredentials] = useState<AWSCredentials | null>(null);
  const [vaultBlob, setVaultBlob] = useState<string | null>(null);
  const [vaultSalt, setVaultSalt] = useState<string | null>(null);
  const [bucket, setBucket] = useState<BucketConfig | null>(null);
  // The user whose vault lookup has finished, successfully or not.
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const { isLoaded, userId } = useAuth();
  const isLoading = !isLoaded || (!!userId && loadedFor !== userId);

  const clearVault = useCallback(() => {
    setVaultBlob(null);
    setVaultSalt(null);
    setCredentials(null);
    setBucket(null);
    forgetPin();
  }, []);

  useEffect(() => {
    let stale = false;

    async function fetchBlob() {
      if (!isLoaded || !userId) return;

      try {
        const data = await fetchVault();
        if (data) {
          if (stale) return;
          setBucket({
            bucketName: data.bucketName,
            awsRegion: data.awsRegion,
          });

          if (data.encryptedBlob && data.vaultSalt) {
            setVaultBlob(data.encryptedBlob);
            setVaultSalt(data.vaultSalt);

            try {
              const storedPassword = sessionStorage.getItem("vault_password");
              if (storedPassword) {
                const decrypted = await decryptVault(
                  data.encryptedBlob,
                  storedPassword,
                  data.vaultSalt,
                );
                if (stale) return;
                if (decrypted && decrypted.awsAccessKeyId) {
                  setCredentials({
                    accessKeyId: decrypted.awsAccessKeyId,
                    secretAccessKey: decrypted.awsSecretAccessKey,
                  });
                }
              }
            } catch {
              // Not a load failure: the vault is here, so ask for the PIN.
              forgetPin();
            }
          }
        }
      } catch (error) {
        console.error("Failed to fetch vault data", error);
        if (!stale) setLoadFailed(true);
      } finally {
        if (!stale) setLoadedFor(userId);
      }
    }

    if (isLoaded && !userId) {
      // Reset local vault when Clerk reports sign-out (external state sync).
      // eslint-disable-next-line react-hooks/set-state-in-effect
      clearVault();
      setLoadedFor(null);
      setLoadFailed(false);
    }

    fetchBlob();
    return () => {
      stale = true;
    };
  }, [isLoaded, userId, attempt, clearVault]);

  function retryLoad() {
    setLoadFailed(false);
    setLoadedFor(null);
    setAttempt((n) => n + 1);
  }

  const isLocked = !!vaultBlob && !credentials;

  function rememberPin(password: string) {
    try {
      sessionStorage.setItem("vault_password", password);
    } catch {
      // Storage can be disabled. Ask for the PIN again on reload.
    }
  }

  function lockVault() {
    setCredentials(null);
    forgetPin();
  }

  async function disconnect() {
    await deleteVault();
    clearVault();
  }

  const unlockVault = async (password: string) => {
    if (!vaultBlob || !vaultSalt) return false;

    try {
      const data = await decryptVault(vaultBlob, password, vaultSalt);
      if (data && data.awsAccessKeyId) {
        setCredentials({
          accessKeyId: data.awsAccessKeyId,
          secretAccessKey: data.awsSecretAccessKey,
        });
        rememberPin(password);
        return true;
      }
      return false;
    } catch (e: unknown) {
      if (e instanceof Error && e.message !== "Incorrect Password") {
        console.error("Failed to unlock vault", e);
      }
      return false;
    }
  };

  const setVaultData = (
    blob: string,
    salt: string,
    config: BucketConfig,
    savedCredentials: AWSCredentials,
    password: string,
  ) => {
    setVaultBlob(blob);
    setVaultSalt(salt);
    setBucket(config);
    // Activate the newly saved keys together with their bucket. The previous
    // render's unlockVault still closes over the old encrypted blob.
    setCredentials(savedCredentials);
    rememberPin(password);
  };

  return {
    isLocked,
    credentials,
    unlockVault,
    lockVault,
    disconnect,
    setVaultData,
    hasCredentials: bucket !== null,
    bucket,
    isLoading,
    loadFailed,
    retryLoad,
  };
}
