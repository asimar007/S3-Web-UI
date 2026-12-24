export interface SavedVault {
  encryptedBlob: string | null;
  vaultSalt: string | null;
  awsRegion: string;
  bucketName: string;
}

/**
 * Resolves to null only when the user has no vault yet. Any other failure
 * throws: offering setup then would let the user overwrite a vault that exists.
 */
export async function fetchVault(): Promise<SavedVault | null> {
  const res = await fetch("/api/user/credentials");
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Credentials request failed: ${res.status}`);
  return res.json();
}

export async function deleteVault(): Promise<void> {
  const res = await fetch("/api/user/credentials", { method: "DELETE" });
  if (!res.ok) throw new Error(`Disconnect failed: ${res.status}`);
}
