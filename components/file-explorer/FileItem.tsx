import { Button } from "@/components/ui/button";
import { Download, Trash2, Loader2 } from "lucide-react";
import FileIcon from "./FileIcon";
import { S3Object } from "./types";
import { formatFileSize, formatDate } from "./utils";

interface FileItemProps {
  file: S3Object;
  prefix?: string;
  depth?: number;
  onDownload: (fileKey: string) => void;
  onDelete: (fileKey: string) => void;
  isDeleting: boolean;
  isDownloading?: boolean;
}

export default function FileItem({
  file,
  prefix = "",
  depth = 0,
  onDownload,
  onDelete,
  isDeleting,
  isDownloading = false,
}: FileItemProps) {
  const fileName = file.Key.slice(prefix.length);
  const size = formatFileSize(file.Size);

  return (
    <div className="file-row hover:bg-background">
      <div
        className="flex min-w-0 items-center gap-3"
        style={{
          paddingLeft: `calc(20px + ${Math.min(depth, 4)} * var(--tree-indent))`,
        }}
      >
        <FileIcon fileName={fileName} />
        <div className="min-w-0">
          <span className="block truncate text-sm" title={fileName}>
            {fileName}
          </span>
          <span className="file-meta block sm:hidden">{size}</span>
        </div>
      </div>
      <span className="file-meta hidden sm:block">{size}</span>
      <time dateTime={file.LastModified} className="file-meta hidden sm:block">
        {formatDate(file.LastModified)}
      </time>
      <div className="flex justify-end text-charcoal">
        <Button
          variant="ghost"
          size="icon"
          className="size-9"
          onClick={() => onDownload(file.Key)}
          disabled={isDownloading}
          title={isDownloading ? "Preparing…" : "Download"}
          aria-label={`Download ${fileName}`}
        >
          {isDownloading ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Download size={16} />
          )}
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="size-9"
          onClick={() => onDelete(file.Key)}
          disabled={isDeleting}
          title="Delete file"
          aria-label={`Delete ${fileName}`}
        >
          {isDeleting ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Trash2 size={16} />
          )}
        </Button>
      </div>
    </div>
  );
}
