import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  CloudUpload,
  FolderOpen,
  FolderPlus,
  Info,
  Loader2,
  RefreshCw,
  SearchX,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { cn } from "@/lib/utils";
import type { BucketConfig, S3Response } from "../types";
import ConfirmDeleteModal from "../ConfirmDeleteModal";
import CreateFolderModal from "../CreateFolderModal";
import { Details } from "./Details";
import { filterItems, listItems, type Filter, type Sort } from "./listing";
import { ObjectItem, type ItemAction } from "./ObjectItem";
import { ColumnHeaders, Toolbar } from "./Toolbar";
import { UploadDialog } from "./UploadDialog";

interface DashboardProps {
  bucket: BucketConfig;
  data: S3Response;
  folderContents: Map<string, S3Response>;
  expandedFolders: Set<string>;
  loadingFolders: Set<string>;
  downloadingFiles: Set<string>;
  uploadingFiles: Set<string>;
  onToggle: (prefix: string) => void;
  onDownload: (key: string) => void;
  onDelete: (key: string) => void;
  onCreateFolder: (name: string) => void;
  onFileUpload: (prefix: string, files: File[]) => void;
  onLoadMore?: (prefix: string) => void;
  onRefresh?: () => Promise<void>;
  /** Landing page preview: sample data, nothing to refresh. */
  demo?: boolean;
}

export function DashboardExplorer({
  bucket,
  data,
  folderContents,
  expandedFolders,
  loadingFolders,
  downloadingFiles,
  uploadingFiles,
  onToggle,
  onDownload,
  onDelete,
  onCreateFolder,
  onFileUpload,
  onLoadMore,
  onRefresh,
  demo,
}: DashboardProps) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("All items");
  const [sort, setSort] = useState<Sort>({ by: "name", descending: false });
  const [grid, setGrid] = useState(false);
  const [selection, select] = useState<string>();
  const [mobileDetails, setMobileDetails] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [creating, setCreating] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [upload, setUpload] = useState<{
    prefix: string;
    files: File[];
  } | null>(null);
  const [dragging, setDragging] = useState(false);

  const all = useMemo(
    () => listItems(data, folderContents, expandedFolders, sort),
    [data, folderContents, expandedFolders, sort],
  );
  // Typing stays instant; a long list catches up right after.
  const listQuery = useDeferredValue(query);
  const items = useMemo(
    () => filterItems(all, listQuery, filter),
    [all, listQuery, filter],
  );
  const selected = items.find((item) => item.key === selection);
  // Prefixes with more entries in S3. "" is the bucket root.
  const partial = all
    .filter(
      (item) =>
        item.folder &&
        expandedFolders.has(item.key) &&
        folderContents.get(item.key)?.nextToken,
    )
    .map((item) => item.key);
  if (data.nextToken) partial.unshift("");
  const filtered = !!listQuery.trim() || filter !== "All items";

  function clearFilters() {
    setQuery("");
    setFilter("All items");
  }
  function onSort(by: Sort["by"]) {
    setSort((current) => ({
      by,
      descending: by === current.by ? !current.descending : by !== "name",
    }));
  }
  function showDetails(key?: string) {
    select(key);
    setMobileDetails(!window.matchMedia("(min-width: 64rem)").matches);
  }
  function reviewUpload(prefix = "", files: File[] = []) {
    setMobileDetails(false);
    setUpload({ prefix, files });
  }
  async function refresh() {
    if (!onRefresh) return;
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  }
  const details = {
    bucket,
    selected,
    items,
    onUpload: reviewUpload,
    onDownload,
    downloading: !!selected && downloadingFiles.has(selected.key),
  };

  function onItemAction(action: ItemAction, key: string) {
    if (action === "details") showDetails(key);
    if (action === "upload") reviewUpload(key);
    if (action === "download") onDownload(key);
    if (action === "delete") setPendingDelete(key);
    if (action === "toggle") {
      const expanded = expandedFolders.has(key);
      if (!expanded) clearFilters();
      select(expanded ? undefined : key);
      onToggle(key);
    }
  }
  // Rows get one callback that never changes, so unchanged rows can skip
  // rendering. The ref keeps it pointed at the newest handlers.
  const latestAction = useRef(onItemAction);
  useEffect(() => {
    latestAction.current = onItemAction;
  });
  const rowAction = useCallback(
    (action: ItemAction, key: string) => latestAction.current(action, key),
    [],
  );

  const Heading = demo ? "h2" : "h1";

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-5 sm:mb-8">
        <div className="flex items-center gap-2 max-sm:w-full max-sm:justify-between">
          <Heading className="text-[clamp(34px,4vw,44px)] leading-[1.1] font-[450] tracking-[-.055em]">
            File explorer
          </Heading>
          <Button
            size="icon"
            variant="ghost"
            className="size-9 lg:hidden"
            aria-label="Bucket overview"
            onClick={() => showDetails()}
          >
            <Info size={18} />
          </Button>
        </div>
        <div className="flex items-center gap-2 max-sm:w-full">
          {onRefresh && (
            <Button
              size="icon"
              variant="outline"
              title="Refresh listing"
              aria-label="Refresh listing"
              disabled={refreshing || loadingFolders.size > 0}
              onClick={refresh}
            >
              <RefreshCw
                size={16}
                className={cn(refreshing && "animate-spin")}
              />
            </Button>
          )}
          <Button
            variant="outline"
            className="max-sm:flex-1 max-sm:px-2 max-[360px]:gap-1"
            onClick={() => setCreating(true)}
          >
            <FolderPlus size={16} />
            New folder
          </Button>
          <Button
            className="max-sm:flex-1 max-sm:px-2 max-[360px]:gap-1"
            onClick={() => reviewUpload()}
          >
            <Upload size={16} />
            Upload files
          </Button>
        </div>
      </div>
      <div
        className="relative grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_292px]"
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes("Files")) {
            e.preventDefault();
            setDragging(true);
          }
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null))
            setDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (e.dataTransfer.files.length)
            reviewUpload("", Array.from(e.dataTransfer.files));
        }}
      >
        <section aria-label="Bucket contents" className="panel min-w-0">
          <Toolbar
            query={query}
            filter={filter}
            sort={sort}
            grid={grid}
            onQuery={setQuery}
            onFilter={setFilter}
            onSort={onSort}
            onGrid={setGrid}
          />
          {!!uploadingFiles.size && (
            <div
              role="status"
              className="flex items-center gap-2 border-t px-5 py-3 text-sm"
            >
              <Loader2 size={15} className="animate-spin" />
              Uploading{" "}
              <span className="truncate">
                {uploadingFiles.size === 1
                  ? Array.from(uploadingFiles)[0]
                  : uploadingFiles.size + " files"}
              </span>
            </div>
          )}
          {!grid && <ColumnHeaders sort={sort} onSort={onSort} />}
          {items.length ? (
            <div
              className={
                grid
                  ? "grid grid-cols-2 gap-2 border-t p-3 max-[360px]:grid-cols-1 sm:grid-cols-[repeat(auto-fill,minmax(172px,1fr))] sm:gap-3 sm:p-4"
                  : "divide-y max-sm:border-t"
              }
            >
              {items.map((item) => (
                <ObjectItem
                  key={item.key}
                  item={item}
                  bucket={bucket.bucketName}
                  grid={grid}
                  flat={filtered}
                  expanded={expandedFolders.has(item.key)}
                  active={selected?.key === item.key}
                  loading={loadingFolders.has(item.key)}
                  downloading={downloadingFiles.has(item.key)}
                  onAction={rowAction}
                />
              ))}
            </div>
          ) : (
            <div className="flex min-h-80 flex-col items-center justify-center gap-3 px-5 text-center">
              {filtered ? (
                <SearchX size={32} strokeWidth={1.4} />
              ) : (
                <FolderOpen size={36} strokeWidth={1.4} />
              )}
              <h2 className="text-xl font-medium tracking-tight">
                {filtered ? "No matching items" : "Your bucket is empty"}
              </h2>
              <p className="max-w-xs text-sm text-muted-foreground">
                {filtered
                  ? "Search covers the root and expanded folders."
                  : "Upload your first file or drag it here."}
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-2"
                onClick={filtered ? clearFilters : () => reviewUpload()}
              >
                {filtered ? "Clear filters" : "Choose files"}
              </Button>
            </div>
          )}
          {partial.length > 0 && (
            <div className="space-y-3 border-t p-4 text-sm text-muted-foreground">
              <p>
                There are more items in S3. Search and totals cover only the
                items shown.
              </p>
              <div className="flex flex-wrap gap-2">
                {partial.map((prefix) => (
                  <Button
                    key={prefix}
                    variant="outline"
                    size="sm"
                    className="max-w-full"
                    disabled={refreshing || loadingFolders.has(prefix)}
                    onClick={() => onLoadMore?.(prefix)}
                  >
                    {loadingFolders.has(prefix) && (
                      <Loader2 size={14} className="animate-spin" />
                    )}
                    <span className="truncate">
                      Load more from {prefix || "bucket root"}
                    </span>
                  </Button>
                ))}
              </div>
            </div>
          )}
          <div
            role="status"
            className="file-meta flex flex-wrap justify-between gap-2 border-t px-4 py-3.5 sm:px-6"
          >
            <span>
              {items.length}
              {filtered && " of " + all.length}{" "}
              {all.length === 1 ? "item" : "items"}
            </span>
            {filtered && (
              <button
                onClick={clearFilters}
                className="hover:text-foreground hover:underline"
              >
                Clear filters
              </button>
            )}
          </div>
        </section>
        <aside className="sticky top-[88px] hidden space-y-4 lg:block">
          <Details {...details} onClose={() => select(undefined)} />
          <button
            className="flex w-full flex-col items-center gap-2 rounded-md border border-dashed border-input p-6 text-[13px] hover:border-charcoal hover:bg-card"
            onClick={() => reviewUpload()}
          >
            <CloudUpload size={24} strokeWidth={1.5} />
            <span>
              Drop files here or{" "}
              <span className="underline underline-offset-4">browse</span>
            </span>
            <span className="file-meta">Upload to bucket root</span>
          </button>
        </aside>
        {dragging && (
          <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center gap-3 rounded-md border border-dashed border-foreground bg-card/95 pt-24">
            <CloudUpload size={32} />
            Drop to review files for the bucket root
          </div>
        )}
      </div>
      {mobileDetails && (
        <Modal
          title={selected ? "Item details" : "Bucket overview"}
          onClose={() => {
            setMobileDetails(false);
            select(undefined);
          }}
        >
          <Details {...details} />
        </Modal>
      )}
      {upload && (
        <UploadDialog
          target={`s3://${bucket.bucketName}/${upload.prefix}`}
          initial={upload.files}
          onClose={() => setUpload(null)}
          onUpload={(files) => {
            clearFilters();
            onFileUpload(upload.prefix, files);
            setUpload(null);
          }}
        />
      )}
      <CreateFolderModal
        isOpen={creating}
        onClose={() => setCreating(false)}
        onCreateFolder={(name) => {
          clearFilters();
          onCreateFolder(name);
        }}
      />
      <ConfirmDeleteModal
        demo={demo}
        fileKey={pendingDelete}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) onDelete(pendingDelete);
          setPendingDelete(null);
        }}
      />
    </>
  );
}
