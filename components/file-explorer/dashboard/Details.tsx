import {
  Copy,
  Database,
  Download,
  File,
  Folder,
  Globe,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { formatDate, formatFileSize } from "../utils";
import type { BucketConfig } from "../types";
import { Artwork } from "./Artwork";
import type { Item } from "./listing";

export async function copyUri(bucket: string, key = "") {
  try {
    await navigator.clipboard.writeText(`s3://${bucket}/${key}`);
    toast.success("S3 URI copied");
  } catch {
    toast.error("Couldn’t copy the S3 URI. Check your clipboard permissions.");
  }
}

interface DetailsProps {
  bucket: BucketConfig;
  selected?: Item;
  items: Item[];
  onClose?: () => void;
  onUpload: (prefix: string) => void;
  onDownload: (key: string) => void;
  downloading: boolean;
}

function ListingSummary({ items }: { items: Item[] }) {
  const folders = items.filter((item) => item.folder).length;
  const files = items.length - folders;
  const size = items.reduce(
    (total, item) => total + (item.folder ? 0 : (item.size ?? 0)),
    0,
  );
  return (
    <div className="border-t p-5">
      <div className="mb-3 flex items-center justify-between">
        <p className="stamp text-muted-foreground">In view</p>
        <span className="file-meta" title="Total size of files currently shown">
          {formatFileSize(size)}
        </span>
      </div>
      <div
        aria-hidden="true"
        className="mb-4 flex h-2.5 gap-0.5 overflow-hidden rounded-sm bg-muted"
      >
        {folders > 0 && (
          <span className="bg-foreground" style={{ flex: folders }} />
        )}
        {files > 0 && <span className="bg-faint" style={{ flex: files }} />}
      </div>
      <div className="flex flex-wrap justify-between gap-2 text-[13px] text-charcoal">
        <span className="flex items-center gap-2">
          <Folder size={14} fill="currentColor" className="text-foreground" />
          {folders} {folders === 1 ? "folder" : "folders"}
        </span>
        <span className="flex items-center gap-2">
          <File size={14} fill="var(--faint)" stroke="var(--faint)" />
          {files} {files === 1 ? "file" : "files"}
        </span>
      </div>
    </div>
  );
}

export function Details({
  bucket,
  selected,
  items,
  onClose,
  onUpload,
  onDownload,
  downloading,
}: DetailsProps) {
  const Icon = !selected ? Database : selected.folder ? Folder : File;
  const uri = `s3://${bucket.bucketName}/${selected?.key ?? ""}`;
  return (
    <section className="panel">
      <div className="flex h-14 items-center justify-between gap-2 px-5">
        <h2 className="flex items-center gap-2 text-sm font-medium">
          <Icon
            size={16}
            strokeWidth={1.75}
            className="text-muted-foreground"
          />
          {!selected
            ? "Bucket overview"
            : selected.folder
              ? "Folder details"
              : "File details"}
        </h2>
        {selected && onClose && (
          <Button
            variant="ghost"
            size="icon"
            className="-mr-2 size-8"
            aria-label="Close details"
            onClick={onClose}
          >
            <X size={16} />
          </Button>
        )}
      </div>
      <div
        key={selected?.key}
        className={
          selected
            ? "motion-safe:animate-in motion-safe:fade-in motion-safe:duration-150"
            : undefined
        }
      >
        <Artwork item={selected} />
        <div className="p-5 pt-4">
          <h3 className="max-h-32 overflow-auto text-[20px] leading-tight font-medium tracking-[-.04em] wrap-anywhere">
            {selected?.name ?? bucket.bucketName}
          </h3>
          <button
            className="group mt-2 flex w-full items-center gap-2 text-left font-mono text-xs text-muted-foreground hover:text-foreground"
            title={uri}
            aria-label="Copy S3 URI"
            onClick={() => copyUri(bucket.bucketName, selected?.key)}
          >
            <span className="max-h-20 overflow-auto break-all">{uri}</span>
            <Copy size={13} className="shrink-0" />
          </button>
          <dl className="mt-5 space-y-3 text-[13px]">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">Region</dt>
              <dd className="flex items-center gap-1.5 font-mono text-xs">
                <Globe size={13} />
                {bucket.awsRegion}
              </dd>
            </div>
            {selected && (
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Size</dt>
                <dd className="font-mono text-xs">
                  {selected.size === null ? "—" : formatFileSize(selected.size)}
                </dd>
              </div>
            )}
            {selected?.modified && (
              <div className="flex flex-wrap justify-between gap-1">
                <dt className="text-muted-foreground">Modified</dt>
                <dd className="font-mono text-xs">
                  {formatDate(selected.modified)}
                </dd>
              </div>
            )}
          </dl>
        </div>
      </div>
      {!selected ? (
        <ListingSummary items={items} />
      ) : (
        <div className="border-t p-5">
          {selected.folder ? (
            <Button className="w-full" onClick={() => onUpload(selected.key)}>
              <Upload size={16} />
              Upload to folder
            </Button>
          ) : (
            <Button
              className="w-full"
              disabled={downloading}
              onClick={() => onDownload(selected.key)}
            >
              <Download size={16} />
              {downloading ? "Preparing…" : "Download file"}
            </Button>
          )}
        </div>
      )}
    </section>
  );
}
