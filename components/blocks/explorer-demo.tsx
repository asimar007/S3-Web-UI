"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { ExplorerView } from "@/components/file-explorer/ExplorerView";
import type { S3Response } from "@/components/file-explorer/types";
import { formatFileSize } from "@/components/file-explorer/utils";

const initialFolders = ["assets/", "documents/", "backups/"];
const sampleData = {
  "assets/triangle.svg":
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M50 5 100 95H0Z"/></svg>',
  "documents/notes.md":
    "# Project notes\n\nUpdated the brand assets and saved the release configuration.\n",
  "backups/config.json": '{ "version": 1, "theme": "light" }',
  "config.json":
    '{ "version": 2, "name": "Studio", "theme": "light", "assets": "./assets" }',
  "README.md":
    "# Studio\n\nThis is a sample S3 Buddy bucket. Expand a folder to explore its contents.\n",
};

function sampleFiles() {
  return Object.entries(sampleData).map(([key, body], index) => ({
    key,
    blob: new Blob([body], { type: "text/plain" }),
    modified: `2026-09-${24 - index}T10:32:00`,
  }));
}

const idle = new Set<string>();

// A self-contained, tab-local preview. No credentials or S3 endpoints are used.
export function ExplorerDemo() {
  const [folders, setFolders] = useState(initialFolders);
  const [files, setFiles] = useState(sampleFiles);
  const [expanded, setExpanded] = useState(new Set<string>());

  const listing = (prefix: string): S3Response => ({
    folders: prefix ? [] : folders,
    files: files
      .filter(({ key }) => key.slice(0, key.lastIndexOf("/") + 1) === prefix)
      .map(({ key, blob, modified }) => ({
        Key: key,
        Size: blob.size,
        LastModified: modified,
      })),
  });

  const download = (key: string) => {
    const file = files.find((item) => item.key === key);
    if (!file) return;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file.blob);
    link.download = key.split("/").pop()!;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };

  return (
    <section aria-label="File explorer demo">
      <div className="mb-3 flex items-center justify-between gap-3 text-muted-foreground">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="stamp text-foreground">Interactive demo</span>
          <span className="text-[13px]">Files stay in this tab.</span>
        </div>
        <button
          className="flex items-center gap-1.5 text-[13px] hover:text-foreground"
          onClick={() => {
            setFolders(initialFolders);
            setFiles(sampleFiles());
            setExpanded(new Set());
            toast.success("Demo reset");
          }}
        >
          <RotateCcw size={14} /> Reset
        </button>
      </div>
      <ExplorerView
        demo
        bucket={{ bucketName: "studio-assets", awsRegion: "us-east-1" }}
        data={listing("")}
        expandedFolders={expanded}
        folderContents={
          new Map(folders.map((folder) => [folder, listing(folder)]))
        }
        loadingFolders={idle}
        downloadingFiles={idle}
        uploadingFiles={idle}
        deletingFiles={idle}
        onToggle={(folder) => {
          const next = new Set(expanded);
          if (next.has(folder)) next.delete(folder);
          else next.add(folder);
          setExpanded(next);
        }}
        onDownload={download}
        onCreateFolder={(name) => {
          if (folders.includes(name + "/")) {
            toast.error("This folder already exists");
            return;
          }
          setFolders([...folders, name + "/"].sort());
        }}
        onDelete={(key) => setFiles(files.filter((item) => item.key !== key))}
        onFileUpload={(prefix, blob) => {
          if (!blob.size) {
            toast.error("Choose a non-empty file for this demo");
            return;
          }
          const key = prefix + blob.name;
          const modified = new Date().toISOString();
          setFiles((prev) => [
            ...prev.filter((item) => item.key !== key),
            { key, blob, modified },
          ]);
          if (prefix) setExpanded(new Set(expanded).add(prefix));
        }}
        getFolderDisplaySize={(folder) =>
          formatFileSize(
            listing(folder).files.reduce((sum, file) => sum + file.Size, 0),
          )
        }
      />
    </section>
  );
}
