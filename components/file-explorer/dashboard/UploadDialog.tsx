import { useRef, useState } from "react";
import { UploadCloud, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { cn } from "@/lib/utils";
import FileIcon from "../FileIcon";
import { formatFileSize } from "../utils";

interface UploadDialogProps {
  target: string;
  initial: File[];
  onClose: () => void;
  onUpload: (files: File[]) => void;
}

export function UploadDialog({
  target,
  initial,
  onClose,
  onUpload,
}: UploadDialogProps) {
  const [files, setFiles] = useState(() =>
    Array.from(new Map(initial.map((file) => [file.name, file])).values()),
  );
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  function add(next: FileList) {
    const unique = new Map(files.map((file) => [file.name, file]));
    for (const file of Array.from(next)) unique.set(file.name, file);
    setFiles(Array.from(unique.values()));
  }

  return (
    <Modal title="Upload files" onClose={onClose} className="max-w-lg">
      <div className="panel space-y-5 p-6">
        <div>
          <h2 className="heading">Upload files</h2>
          <p className="mt-2 break-all font-mono text-xs text-muted-foreground">
            {target}
          </p>
        </div>
        <input
          type="file"
          multiple
          hidden
          ref={input}
          onChange={(event) => {
            if (event.target.files) add(event.target.files);
            event.target.value = "";
          }}
        />
        <button
          type="button"
          className={cn(
            "flex w-full flex-col items-center gap-2 rounded-md border border-dashed py-8 text-sm hover:bg-muted",
            dragging
              ? "border-foreground bg-muted"
              : "border-input bg-background",
          )}
          onClick={() => input.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            add(e.dataTransfer.files);
          }}
        >
          <UploadCloud size={26} strokeWidth={1.5} />
          <span>
            Drop files here or{" "}
            <span className="underline underline-offset-4">browse</span>
          </span>
        </button>
        {!!files.length && (
          <>
            <ul className="max-h-52 divide-y overflow-y-auto">
              {files.map((file) => (
                <li
                  key={file.name}
                  className="flex items-center gap-2 py-2 text-sm"
                >
                  <FileIcon fileName={file.name} />
                  <span className="min-w-0 flex-1 truncate" title={file.name}>
                    {file.name}
                  </span>
                  <span className="file-meta">{formatFileSize(file.size)}</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8"
                    aria-label={`Remove ${file.name}`}
                    onClick={() => setFiles(files.filter((f) => f !== file))}
                  >
                    <X size={14} />
                  </Button>
                </li>
              ))}
            </ul>
            <p className="text-[13px] text-muted-foreground">
              Files with the same name in this location will be replaced.
            </p>
          </>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={!files.length} onClick={() => onUpload(files)}>
            Upload
            {files.length
              ? ` ${files.length} file${files.length === 1 ? "" : "s"}`
              : ""}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
