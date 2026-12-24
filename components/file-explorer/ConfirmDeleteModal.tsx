import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { Modal } from "@/components/ui/modal";

interface ConfirmDeleteModalProps {
  fileKey: string | null;
  demo?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function ConfirmDeleteModal({
  fileKey,
  demo,
  onCancel,
  onConfirm,
}: ConfirmDeleteModalProps) {
  if (!fileKey) return null;

  const fileName = fileKey.split("/").pop() || fileKey;

  return (
    <Modal title="Delete file" onClose={onCancel}>
      <Card>
        <CardHeader>
          <CardTitle>Delete file</CardTitle>
          <CardDescription className="text-muted-foreground break-all">
            <span className="font-medium text-foreground">{fileName}</span> will
            be removed from{" "}
            {demo ? "this demo only." : "your bucket. This cannot be undone."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              className="flex-1"
              autoFocus
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={onConfirm}
              className="flex-1"
            >
              Delete
            </Button>
          </div>
        </CardContent>
      </Card>
    </Modal>
  );
}
