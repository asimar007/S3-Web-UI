import {
  Folder,
  FolderOpen,
  ChevronRight,
  Loader2,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import FileItem from "./FileItem";
import UploadProgress from "./UploadProgress";
import { S3Response } from "./types";
import { cleanFolderName } from "./utils";

export interface FolderItemProps {
  folder: string;
  prefix?: string;
  depth?: number;
  expandedFolders: Set<string>;
  folderContents: Map<string, S3Response>;
  loadingFolders: Set<string>;
  deletingFiles: Set<string>;
  downloadingFiles: Set<string>;
  uploadingFiles: Set<string>;
  onToggle: (folderPath: string) => void;
  onUpload: (folderPath: string) => void;
  onDownload: (fileKey: string) => void;
  onDelete: (fileKey: string) => void;
  getFolderDisplaySize: (folderPath: string) => string;
}

export default function FolderItem({
  folder,
  prefix = "",
  depth = 0,
  ...props
}: FolderItemProps) {
  const folderName = cleanFolderName(folder, prefix);
  const isExpanded = props.expandedFolders.has(folder);
  const isLoading = props.loadingFolders.has(folder);
  const contents = props.folderContents.get(folder);
  const size = props.getFolderDisplaySize(folder);
  const Icon = isExpanded ? FolderOpen : Folder;

  return (
    <Collapsible open={isExpanded} onOpenChange={() => props.onToggle(folder)}>
      <div className="file-row relative hover:bg-background">
        <CollapsibleTrigger
          className="flex min-w-0 items-center gap-1.5 text-left after:absolute after:inset-0"
          style={{
            paddingLeft: `calc(${Math.min(depth, 4)} * var(--tree-indent))`,
          }}
          title={folderName}
        >
          {isLoading ? (
            <Loader2 className="size-3.5 shrink-0 animate-spin" />
          ) : (
            <ChevronRight
              className={`size-3.5 shrink-0 text-muted-foreground ${isExpanded ? "rotate-90" : ""}`}
            />
          )}
          <Icon
            className="mr-1.5 size-[18px] shrink-0 fill-current"
            strokeWidth={1.5}
          />
          <span className="min-w-0">
            <span className="block truncate text-sm">{folderName}</span>
            {size !== "—" && (
              <span className="file-meta block sm:hidden">{size}</span>
            )}
          </span>
        </CollapsibleTrigger>
        <span className="file-meta hidden sm:block">{size}</span>
        <span className="file-meta hidden sm:block">—</span>
        <Button
          variant="ghost"
          size="icon"
          className="relative size-9 justify-self-end text-charcoal"
          onClick={() => props.onUpload(folder)}
          title="Upload to folder"
          aria-label={`Upload to ${folderName}`}
        >
          <Upload size={16} />
        </Button>
      </div>
      <CollapsibleContent className="divide-y data-[state=open]:border-t">
        <UploadProgress uploadingFiles={props.uploadingFiles} prefix={folder} />
        {contents?.folders.map((child) => (
          <FolderItem
            key={child}
            {...props}
            folder={child}
            prefix={folder}
            depth={depth + 1}
          />
        ))}
        {contents?.files
          .filter((file) => file.Size > 0)
          .map((file) => (
            <FileItem
              key={file.Key}
              file={file}
              prefix={folder}
              depth={depth + 1}
              onDownload={props.onDownload}
              onDelete={props.onDelete}
              isDeleting={props.deletingFiles.has(file.Key)}
              isDownloading={props.downloadingFiles.has(file.Key)}
            />
          ))}
        {contents &&
          !contents.folders.length &&
          !contents.files.some((file) => file.Size > 0) && (
            <p className="px-14 py-4 text-sm text-muted-foreground">
              This folder is empty.
            </p>
          )}
      </CollapsibleContent>
    </Collapsible>
  );
}
