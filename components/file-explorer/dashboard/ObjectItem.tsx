import { memo } from "react";
import {
  ChevronRight,
  Copy,
  Download,
  Ellipsis,
  Info,
  Loader2,
  Trash2,
  Upload,
} from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatFileSize, formatDate } from "../utils";
import FileIcon from "../FileIcon";
import { copyUri } from "./Details";
import { menuClass, optionClass } from "./Toolbar";
import type { Item } from "./listing";

export type ItemAction =
  | "details"
  | "toggle"
  | "upload"
  | "delete"
  | "download";

interface ItemProps {
  item: Item;
  bucket: string;
  active: boolean;
  grid: boolean;
  flat: boolean;
  expanded: boolean;
  loading: boolean;
  downloading: boolean;
  onAction: (action: ItemAction, key: string) => void;
}

function FolderIcon({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 24 22"
      className="size-full"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M1 5a2 2 0 0 1 2-2h6l2.4 2.5H21a2 2 0 0 1 2 2V17H1Z" />
      <path d="M2 8h20" stroke="var(--card)" strokeWidth="2" />
      <path
        d={
          open
            ? "M1 18 4 9.7A2 2 0 0 1 6 8.5h16q2 0 1.4 2l-2.5 7.4Q20.5 20 18 20H2Z"
            : "M1 8.5h22V18a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2Z"
        }
      />
    </svg>
  );
}

export const ObjectItem = memo(function ObjectItem({
  item,
  bucket,
  grid,
  flat,
  active,
  expanded,
  loading,
  downloading,
  onAction,
}: ItemProps) {
  const { folder, name, key, depth, parent, modified } = item;
  const size = item.size === null ? "—" : formatFileSize(item.size);
  const action = folder ? "Upload to" : "Download";
  const QuickIcon = folder ? Upload : Download;
  return (
    <div
      className={cn(
        "group relative text-sm transition-colors",
        grid ? "flex flex-col gap-3 rounded-md border p-3" : "object-row grid",
        active ? "bg-muted" : "hover:bg-background focus-within:bg-background",
        grid && active && "border-charcoal",
      )}
    >
      <button
        className={cn(
          "flex min-w-0 text-left after:absolute after:inset-0",
          grid ? "flex-col gap-3" : "items-center gap-3",
        )}
        style={
          !grid && !flat
            ? {
                paddingLeft: `calc(${Math.min(depth, 5)} * var(--object-indent))`,
              }
            : undefined
        }
        onClick={() => onAction(folder ? "toggle" : "details", key)}
        aria-expanded={folder ? expanded : undefined}
        title={key}
      >
        <span
          className={cn(
            "flex shrink-0 items-center gap-1.5",
            !grid && "w-10 justify-end",
          )}
        >
          {folder &&
            (loading ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <ChevronRight
                className={cn(
                  "size-3.5 text-muted-foreground transition-transform",
                  expanded && "rotate-90",
                )}
              />
            ))}
          <span
            className={cn(
              "grid place-items-center",
              grid
                ? "size-7 [&>svg]:size-7 sm:size-9 sm:[&>svg]:size-9"
                : "size-5 [&>svg]:size-5",
            )}
          >
            {folder ? (
              <FolderIcon open={expanded} />
            ) : (
              <FileIcon fileName={name} />
            )}
          </span>
        </span>
        <span className="min-w-0 max-w-full">
          <span className="block truncate font-[450]">{name}</span>
          {parent && (flat || grid) && (
            <span className="block truncate font-mono text-[11px] text-muted-foreground">
              {parent}
            </span>
          )}
          {!grid && (
            <span className="file-meta sm:hidden">
              {folder && item.size === null ? "Folder" : size}
            </span>
          )}
        </span>
      </button>
      <span className={cn("file-meta", !grid && "hidden sm:block")}>
        {grid && folder && item.size === null ? "Folder" : size}
      </span>
      {!grid && (
        <span className="file-meta hidden sm:block">
          {modified ? (
            <time dateTime={modified}>{formatDate(modified)}</time>
          ) : (
            "—"
          )}
        </span>
      )}
      <div
        className={cn(
          "flex justify-end text-muted-foreground",
          grid
            ? "absolute top-2 right-2"
            : "relative pointer-events-none [&>button]:pointer-events-auto",
        )}
      >
        <Button
          variant="ghost"
          size="icon"
          className="size-8"
          disabled={downloading}
          title={`${action} ${name}`}
          aria-label={`${action} ${name}`}
          onClick={() => onAction(folder ? "upload" : "download", key)}
        >
          {downloading ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <QuickIcon size={16} />
          )}
        </Button>
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="size-8"
              aria-label={`Actions for ${name}`}
            >
              <Ellipsis size={17} />
            </Button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              className={menuClass}
              align="end"
              sideOffset={4}
              collisionPadding={12}
            >
              <DropdownMenu.Item
                className={optionClass}
                onSelect={() => onAction("details", key)}
              >
                <Info size={15} />
                View details
              </DropdownMenu.Item>
              <DropdownMenu.Item
                className={optionClass}
                onSelect={() => copyUri(bucket, key)}
              >
                <Copy size={15} />
                Copy S3 URI
              </DropdownMenu.Item>
              {!folder && (
                <>
                  <DropdownMenu.Separator className="my-1 h-px bg-border" />
                  <DropdownMenu.Item
                    className={optionClass}
                    onSelect={() => onAction("delete", key)}
                  >
                    <Trash2 size={15} />
                    Delete file
                  </DropdownMenu.Item>
                </>
              )}
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </div>
    </div>
  );
});
