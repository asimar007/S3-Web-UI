import { useState } from "react";
import { FolderPlus, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import BucketInfo from "./BucketInfo";
import ConfirmDeleteModal from "./ConfirmDeleteModal";
import StatsBar from "./StatsBar";
import FileListHeader from "./FileListHeader";
import FolderItem, { type FolderItemProps } from "./FolderItem";
import FileItem from "./FileItem";
import UploadProgress from "./UploadProgress";
import EmptyState from "./EmptyState";
import CreateFolderModal from "./CreateFolderModal";
import { BucketConfig, S3Response } from "./types";

type ExplorerViewProps = Omit<
  FolderItemProps,
  "folder" | "prefix" | "depth" | "onUpload"
> & {
  bucket: BucketConfig | null;
  data: S3Response;
  onCreateFolder: (name: string) => void;
  onFileUpload: (folder: string, file: File) => void;
  demo?: boolean;
};

export function ExplorerView({
  bucket,
  data,
  onCreateFolder,
  onFileUpload,
  demo,
  ...rows
}: ExplorerViewProps) {
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [isCreateFolderModalOpen, setIsCreateFolderModalOpen] = useState(false);

  const triggerFileUpload = (folderPath: string) => {
    const input = document.createElement("input");
    input.type = "file";
    input.multiple = true;
    input.onchange = (e) => {
      const files = (e.target as HTMLInputElement).files;
      if (files) {
        Array.from(files).forEach((file) => {
          onFileUpload(folderPath, file);
        });
      }
    };
    input.click();
  };

  return (
    <div className="panel">
      <div className="flex flex-col gap-4 px-4 py-4 sm:px-6 md:flex-row md:items-center md:justify-between">
        <BucketInfo bucketInfo={bucket} />
        <div className="flex shrink-0 gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsCreateFolderModalOpen(true)}
          >
            <FolderPlus size={16} /> New folder
          </Button>
          <Button size="sm" onClick={() => triggerFileUpload("")}>
            <Upload size={16} /> Upload
          </Button>
        </div>
      </div>
      <FileListHeader />
      <div className="divide-y">
        {data.folders.map((folder) => (
          <FolderItem
            key={folder}
            {...rows}
            folder={folder}
            onUpload={triggerFileUpload}
            onDelete={setPendingDelete}
          />
        ))}
        {data.files
          .filter((file) => file.Size > 0)
          .map((file) => (
            <FileItem
              key={file.Key}
              file={file}
              onDownload={rows.onDownload}
              onDelete={setPendingDelete}
              isDeleting={rows.deletingFiles.has(file.Key)}
              isDownloading={rows.downloadingFiles.has(file.Key)}
            />
          ))}
        <UploadProgress uploadingFiles={rows.uploadingFiles} />
        <EmptyState
          data={data}
          uploadingFiles={rows.uploadingFiles}
          onUpload={() => triggerFileUpload("")}
        />
      </div>
      <StatsBar data={data} uploadingFiles={rows.uploadingFiles} />
      <CreateFolderModal
        isOpen={isCreateFolderModalOpen}
        onClose={() => setIsCreateFolderModalOpen(false)}
        onCreateFolder={onCreateFolder}
      />
      <ConfirmDeleteModal
        demo={demo}
        fileKey={pendingDelete}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) rows.onDelete(pendingDelete);
          setPendingDelete(null);
        }}
      />
    </div>
  );
}
