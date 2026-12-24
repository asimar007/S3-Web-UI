import { Loader2 } from "lucide-react";
import { S3Response } from "./types";

interface StatsBarProps {
  data: S3Response;
  uploadingFiles: Set<string>;
}

export default function StatsBar({ data, uploadingFiles }: StatsBarProps) {
  const folders = data.folders.length;
  const files = data.files.filter((file) => file.Size > 0).length;

  return (
    <div
      className="stamp flex flex-wrap items-center gap-3 border-t px-4 py-3 text-muted-foreground sm:px-6"
      aria-live="polite"
    >
      <span>
        {folders} {folders === 1 ? "folder" : "folders"}
      </span>
      <span aria-hidden="true">/</span>
      <span>
        {files} {files === 1 ? "file" : "files"}
      </span>
      {uploadingFiles.size > 0 && (
        <span className="flex items-center gap-2">
          <Loader2 className="size-3 animate-spin" /> {uploadingFiles.size}{" "}
          uploading
        </span>
      )}
    </div>
  );
}
