"use client";

import { useState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";

import { useVault } from "@/components/vault-provider";
import { DashboardExplorer } from "./dashboard/DashboardExplorer";
import { S3Response } from "./types";

const UPLOADS_AT_ONCE = 4;

const countEntries = (listing?: S3Response) =>
  listing ? listing.files.length + listing.folders.length : 0;

// A TypeError is the browser's own "Failed to fetch", which helps nobody.
const failureReason = (error: unknown) =>
  error instanceof Error && !(error instanceof TypeError)
    ? error.message
    : undefined;

/** Adds a page to a listing. An uploaded file may already be shown, so dedupe. */
function appendPage(listing: S3Response, page: S3Response): S3Response {
  const files = new Map(
    [...listing.files, ...page.files].map((file) => [file.Key, file]),
  );
  return {
    files: Array.from(files.values()),
    folders: Array.from(new Set([...listing.folders, ...page.folders])),
    nextToken: page.nextToken,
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

  // Locking the vault or switching buckets unmounts this and stops the queue.
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // Queued files exist only in this page, so ask before it closes.
  const uploading = uploadingFiles.size > 0;
  useEffect(() => {
    if (!uploading) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [uploading]);

  useEffect(() => {
    if (credentials) {
      fetchObjects();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [credentials]);

  const authenticatedFetch = async (url: string, options: RequestInit = {}) => {
    if (!credentials || !bucket) {
      throw new Error("Vault is locked or missing credentials");
    }

    return fetch(url, {
      ...options,
      headers: {
        ...options.headers,
        "x-aws-access-key-id": credentials.accessKeyId,
        "x-aws-secret-access-key": credentials.secretAccessKey,
        "x-s3-bucket": encodeURIComponent(bucket.bucketName),
      },
    });
  };

  async function readPage(prefix: string, token?: string): Promise<S3Response> {
    const params = new URLSearchParams();
    if (prefix) params.set("prefix", prefix);
    if (token) params.set("token", token);
    const response = await authenticatedFetch(`/api/objects?${params}`);
    const result = await response.json().catch(() => null);
    if (!response.ok || !result)
      throw new Error(result?.error || "Could not load bucket contents");
    return result;
  }

  /** Reads from the start, keeping at least as many entries as were shown. */
  async function readListing(prefix: string, shown = 0) {
    let listing = await readPage(prefix);
    while (listing.nextToken && countEntries(listing) < shown) {
      listing = appendPage(
        listing,
        await readPage(prefix, listing.nextToken),
      );
    }
    return listing;
  }

  async function fetchObjects({ silent = false } = {}) {
    if (!silent) setLoading(true);
    setError(null);
    try {
      setData(await readListing("", countEntries(data)));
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
      const listing = await readListing(
        folderPath,
        countEntries(folderContents.get(folderPath)),
      );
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

  async function loadMore(prefix: string) {
    const token = (prefix ? folderContents.get(prefix) : data)?.nextToken;
    if (!token || loadingFolders.has(prefix)) return;
    setLoadingFolders((prev) => new Set(prev).add(prefix));
    try {
      const page = await readPage(prefix, token);
      patchScope(prefix, (scope) => appendPage(scope, page));
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not load more items",
      );
    } finally {
      setLoadingFolders((prev) => {
        const next = new Set(prev);
        next.delete(prefix);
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

  async function uploadFile(key: string, body: Blob) {
    const response = await authenticatedFetch(
      `/api/upload?key=${encodeURIComponent(key)}`,
    );
    const result = await response.json().catch(() => null);
    if (!response.ok || !result) throw new Error(result?.error);

    const putResponse = await fetch(result.url, {
      method: "PUT",
      body,
      headers: { "Content-Type": body.type },
    });
    if (!putResponse.ok) throw new Error("S3 rejected the upload");
  }

  const handleFileUpload = async (folderPath: string, files: File[]) => {
    if (!credentials) return;
    const queue = files.map((file) => ({ key: folderPath + file.name, file }));
    const uploaded: string[] = [];
    const failed: string[] = [];
    let reason: string | undefined;
    // Read the keys now: React runs the updater after workers start the queue.
    const keys = queue.map((q) => q.key);
    setUploadingFiles((prev) => new Set([...prev, ...keys]));

    async function work() {
      while (mounted.current) {
        const next = queue.shift();
        if (!next) return;
        const { key, file } = next;
        try {
          await uploadFile(key, file);
          uploaded.push(file.name);
          // The row we add is accurate, so the listing needs no reload.
          patchScope(folderPath, (scope) => ({
            ...scope,
            files: [
              ...scope.files.filter((f) => f.Key !== key),
              {
                Key: key,
                Size: file.size,
                LastModified: new Date().toISOString(),
              },
            ],
          }));
        } catch (error) {
          console.error(error);
          failed.push(file.name);
          reason ||= failureReason(error);
        } finally {
          setUploadingFiles((prev) => {
            const newSet = new Set(prev);
            newSet.delete(key);
            return newSet;
          });
        }
      }
    }
    await Promise.all(Array.from({ length: UPLOADS_AT_ONCE }, work));

    const label = (names: string[]) =>
      names.length === 1 ? names[0] : `${names.length} files`;
    if (uploaded.length) toast.success(`Uploaded ${label(uploaded)}`);
    if (failed.length)
      toast.error(`Could not upload ${label(failed)}`, { description: reason });
    if (queue.length)
      toast.warning(
        `Upload stopped. Not uploaded: ${label(queue.map((q) => q.file.name))}`,
      );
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

    try {
      await uploadFile(
        folderKey,
        new Blob([], { type: "application/x-directory" }),
      );
      toast.success(`Created ${folderName}`);
    } catch (error) {
      console.error(error);
      toast.error("Could not create that folder", {
        description: failureReason(error),
      });
      setData((prev) => ({
        ...prev,
        folders: prev.folders.filter((f) => f !== folderKey),
      }));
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
      onLoadMore={loadMore}
      onDownload={handleFileDownload}
      onDelete={handleFileDelete}
      onCreateFolder={handleCreateFolder}
      onRefresh={refreshListing}
    />
  );
}
