import { Loader2 } from "lucide-react";

interface UploadProgressProps {
  uploadingFiles: Set<string>;
  /** Listing this row belongs to; "" is the bucket root. */
  prefix?: string;
}

export default function UploadProgress({
  uploadingFiles,
  prefix = "",
}: UploadProgressProps) {
  // Only direct children: a key uploading into a subfolder belongs to that
  // folder's listing, not to this one.
  const inScope = Array.from(uploadingFiles).filter(
    (key) => key.startsWith(prefix) && !key.slice(prefix.length).includes("/"),
  );

  if (inScope.length === 0) return null;

  return (
    <>
      {inScope.map((key) => (
        <div
          key={key}
          className="flex items-center gap-3 bg-background px-6 py-4 text-sm"
        >
          <Loader2 className="size-4 shrink-0 animate-spin" />
          <span className="truncate">{key.slice(prefix.length)}</span>
          <span className="stamp text-muted-foreground">Uploading…</span>
        </div>
      ))}
    </>
  );
}
