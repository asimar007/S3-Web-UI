"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";

import { useVault } from "@/components/vault-provider";
import { DashboardExplorer } from "./dashboard/DashboardExplorer";
import { S3Response } from "./types";

// Older listings can omit files when a prefix contains only subfolders.
function normalizeListing(listing: Partial<S3Response> | null): S3Response {
  return {
    files: Array.isArray(listing?.files) ? listing.files : [],
    truncated: listing?.truncated === true,
    folders: Array.isArray(listing?.folders) ? listing.folders : [],
  };
}

export default function FileExplorer() {
  const [data, setData] = useState<S3Response>({ files: [], folders: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(
    new Set(),
  );
  const [folderContents, setFolderContents] = useState<Map<string, S3Response>>(
    new Map(),
  );
  const [loadingFolders, setLoadingFolders] = useState<Set<string>>(new Set());
  const [uploadingFiles, setUploadingFiles] = useState<Set<string>>(new Set());

  const [downloadingFiles, setDownloadingFiles] = useState<Set<string>>(
    new Set(),
  );
  const { credentials, bucket } = useVault();

  useEffect(() => {
    if (credentials) {
      fetchObjects();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [credentials]);

  const authenticatedFetch = async (url: string, options: RequestInit = {}) => {
    if (!credentials) {
      throw new Error("Vault is locked or missing credentials");
    }

    return fetch(url, {
      ...options,
      headers: {
        ...options.headers,
        "x-aws-access-key-id": credentials.accessKeyId,
        "x-aws-secret-access-key": credentials.secretAccessKey,
      },
    });
  };

  async function readListing(prefix = "") {
    const suffix = prefix ? `?prefix=${encodeURIComponent(prefix)}` : "";
    const response = await authenticatedFetch(`/api/objects${suffix}`);
    const result = await response.json();
    if (!response.ok)
      throw new Error(result.error || "Could not load bucket contents");
    return normalizeListing(result);
  }

  async function fetchObjects({ silent = false } = {}) {
    if (!silent) setLoading(true);
    setError(null);
    try {
      setData(await readListing());
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Could not load bucket contents";
      if (silent) toast.error(message);
      else setError(message);
    } finally {
      if (!silent) setLoading(false);
    }
  }

  async function fetchFolderContents(folderPath: string, force = false) {
    if (
      !force &&
      (folderContents.has(folderPath) || loadingFolders.has(folderPath))
    )
      return;
    setLoadingFolders((prev) => new Set(prev).add(folderPath));
    try {
      const listing = await readListing(folderPath);
      setFolderContents((prev) => new Map(prev).set(folderPath, listing));
    } catch {
      toast.error(`Could not load ${folderPath}`);
      if (!force)
        setExpandedFolders((prev) => {
          const next = new Set(prev);
          next.delete(folderPath);
          return next;
        });
    } finally {
      setLoadingFolders((prev) => {
        const next = new Set(prev);
        next.delete(folderPath);
        return next;
      });
    }
  }

  async function refreshListing() {
    setFolderContents(
      (prev) => new Map([...prev].filter(([key]) => expandedFolders.has(key))),
    );
    await Promise.all([
      fetchObjects({ silent: true }),
      ...Array.from(expandedFolders, (key) => fetchFolderContents(key, true)),
    ]);
  }

  /** Applies a local edit to whichever listing owns `prefix` ("" is the root). */
  const patchScope = (
    prefix: string,
    fn: (scope: S3Response) => S3Response,
  ) => {
    if (prefix === "") {
      setData(fn);
      return;
    }
    setFolderContents((prev) => {
      const current = prev.get(prefix);
      if (!current) return prev;
      return new Map(prev).set(prefix, fn(current));
    });
  };

  const revalidate = async (prefix: string) => {
    if (prefix === "") await fetchObjects({ silent: true });
    else if (folderContents.has(prefix))
      await fetchFolderContents(prefix, true);
  };

  const toggleFolder = async (folderPath: string) => {
    if (expandedFolders.has(folderPath)) {
      setExpandedFolders((prev) => {
        const newSet = new Set(prev);
        for (const key of prev)
          if (key.startsWith(folderPath)) newSet.delete(key);
        return newSet;
      });
    } else {
      setExpandedFolders((prev) => new Set(prev).add(folderPath));
      await fetchFolderContents(folderPath);
    }
  };

  const handleFileUpload = async (folderPath: string, file: File) => {
    if (!credentials) return;
    const fullKey = `${folderPath}${file.name}`;
    setUploadingFiles((prev) => new Set(prev).add(fullKey));

    try {
      const uploadResponse = await authenticatedFetch(
        `/api/upload?key=${encodeURIComponent(fullKey)}`,
      );
      if (!uploadResponse.ok) {
        const errorData = await uploadResponse.json();
        toast.error(errorData.error || `Could not upload ${file.name}`);
        return;
      }

      const { url } = await uploadResponse.json();
      const putResponse = await fetch(url, {
        method: "PUT",
        body: file,
        headers: { "Content-Type": file.type },
      });

      if (!putResponse.ok) {
        toast.error(`Could not upload ${file.name}`);
        return;
      }

      patchScope(folderPath, (scope) => ({
        ...scope,
        files: [
          ...scope.files.filter((f) => f.Key !== fullKey),
          {
            Key: fullKey,
            Size: file.size,
            LastModified: new Date().toISOString(),
          },
        ],
      }));
      toast.success(`Uploaded ${file.name}`);
      revalidate(folderPath);
    } catch (error) {
      console.error(error);
      toast.error(`Could not upload ${file.name}`);
    } finally {
      setUploadingFiles((prev) => {
        const newSet = new Set(prev);
        newSet.delete(fullKey);
        return newSet;
      });
    }
  };

  const handleFileDownload = async (fileKey: string) => {
    if (!credentials) return;
    setDownloadingFiles((prev) => new Set(prev).add(fileKey));

    try {
      const response = await authenticatedFetch(
        `/api/download?key=${encodeURIComponent(fileKey)}`,
      );
      if (!response.ok) {
        const errorData = await response.json();
        toast.error(errorData.error || "Could not prepare that download");
        return;
      }

      // Handing the signed URL to a detached iframe keeps an S3 error page from
      // replacing the explorer, which navigating the tab directly would do.
      const { url } = await response.json();
      const frame = document.createElement("iframe");
      frame.style.display = "none";
      frame.src = url;
      document.body.appendChild(frame);
      setTimeout(() => frame.remove(), 60_000);
    } catch (error) {
      console.error(error);
      toast.error("Could not prepare that download");
    } finally {
      setDownloadingFiles((prev) => {
        const newSet = new Set(prev);
        newSet.delete(fileKey);
        return newSet;
      });
    }
  };

  const handleFileDelete = async (fileKey: string) => {
    if (!credentials) return;
    const prefix = fileKey.substring(0, fileKey.lastIndexOf("/") + 1);

    // Drop the row now; a failed request puts it back via revalidate below.
    patchScope(prefix, (scope) => ({
      ...scope,
      files: scope.files.filter((f) => f.Key !== fileKey),
    }));

    try {
      const response = await authenticatedFetch(
        `/api/delete?key=${encodeURIComponent(fileKey)}`,
        { method: "DELETE" },
      );

      if (response.ok) {
        toast.success(`Deleted ${fileKey.split("/").pop()}`);
      } else {
        const errorData = await response.json();
        toast.error(errorData.error || "Could not delete that file");
        await revalidate(prefix);
      }
    } catch (error) {
      console.error(error);
      toast.error("Could not delete that file");
      await revalidate(prefix);
    }
  };

  const handleCreateFolder = async (folderName: string) => {
    if (!credentials) return;
    const folderKey = `${folderName}/`;

    if (data.folders.includes(folderKey)) {
      toast.error(`"${folderName}" already exists`);
      return;
    }

    setData((prev) => ({
      ...prev,
      folders: [...prev.folders, folderKey].sort(),
    }));

    const undo = () =>
      setData((prev) => ({
        ...prev,
        folders: prev.folders.filter((f) => f !== folderKey),
      }));

    try {
      const response = await authenticatedFetch(
        `/api/upload?key=${encodeURIComponent(folderKey)}`,
      );
      if (!response.ok) {
        const errorData = await response.json();
        toast.error(errorData.error || "Could not create that folder");
        undo();
        return;
      }

      const { url } = await response.json();
      const putResponse = await fetch(url, {
        method: "PUT",
        body: "",
        headers: { "Content-Type": "application/x-directory" },
      });

      if (putResponse.ok) {
        toast.success(`Created ${folderName}`);
      } else {
        toast.error("Could not create that folder");
        undo();
      }
    } catch (error) {
      console.error(error);
      toast.error("Could not create that folder");
      undo();
    }
  };

  if (!bucket) return null;
  if (loading) {
    return (
      <div role="status" className="space-y-8 motion-safe:animate-pulse">
        <span className="sr-only">Loading bucket contents</span>
        <div className="h-12 w-52 rounded-md bg-accent" />
        <div className="grid gap-6 lg:grid-cols-[1fr_292px]">
          <div className="panel divide-y">
            {Array.from({ length: 7 }, (_, i) => (
              <div key={i} className="p-5">
                <div className="h-4 w-1/3 rounded bg-muted" />
              </div>
            ))}
          </div>
          <div className="panel hidden p-5 lg:block">
            <div className="h-44 rounded-md bg-muted" />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-2 sm:p-4">
        <Alert variant="destructive">
          <AlertDescription className="flex flex-col items-start gap-3">
            <span>{error}</span>
            <Button variant="outline" size="sm" onClick={() => fetchObjects()}>
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <DashboardExplorer
      bucket={bucket}
      data={data}
      expandedFolders={expandedFolders}
      folderContents={folderContents}
      loadingFolders={loadingFolders}
      downloadingFiles={downloadingFiles}
      uploadingFiles={uploadingFiles}
      onToggle={toggleFolder}
      onFileUpload={handleFileUpload}
      onDownload={handleFileDownload}
      onDelete={handleFileDelete}
      onCreateFolder={handleCreateFolder}
      onRefresh={refreshListing}
    />
  );
}
