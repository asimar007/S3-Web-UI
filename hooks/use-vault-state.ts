"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@clerk/nextjs";
import { decryptVault } from "@/lib/crypto-client";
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

  useEffect(() => {
    let stale = false;

    async function fetchBlob() {
      if (!isLoaded || !userId) return;

      try {
        const res = await fetch("/api/user/credentials");
        // Only 404 means "no vault yet". Offering setup after any other failure
        // would let the user overwrite a vault that still exists.
        if (!res.ok && res.status !== 404) {
          throw new Error(`Credentials request failed: ${res.status}`);
        }
        if (res.ok) {
          const data = await res.json();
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
      setVaultBlob(null);
      setVaultSalt(null);
      setCredentials(null);
      setBucket(null);
      setLoadedFor(null);
      setLoadFailed(false);
      forgetPin();
    }

    fetchBlob();
    return () => {
      stale = true;
    };
  }, [isLoaded, userId, attempt]);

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
    setVaultData,
    hasCredentials: bucket !== null,
    bucket,
    isLoading,
    loadFailed,
    retryLoad,
  };
}
