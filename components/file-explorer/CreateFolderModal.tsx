import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";

import { Modal } from "@/components/ui/modal";

interface CreateFolderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateFolder: (folderName: string) => void;
}

export default function CreateFolderModal({
  isOpen,
  onClose,
  onCreateFolder,
}: CreateFolderModalProps) {
  const [folderName, setFolderName] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!folderName.trim()) {
      setError("Folder name is required");
      return;
    }

    if (folderName.includes("/") || folderName.includes("\\")) {
      setError("Folder name cannot contain slashes");
      return;
    }

    if (folderName.trim().length > 50) {
      setError("Folder name must be 50 characters or fewer");
      return;
    }

    onCreateFolder(folderName.trim());
    setFolderName("");
    onClose();
  };

  const handleClose = () => {
    setFolderName("");
    setError(null);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <Modal title="New folder" onClose={handleClose}>
      <Card>
        <CardHeader>
          <CardTitle>New folder</CardTitle>
          <CardDescription className="text-muted-foreground">
            Create a folder at the root of this bucket.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label
                htmlFor="folderName"
                className="text-foreground font-medium"
              >
                Folder Name
              </Label>
              <Input
                id="folderName"
                type="text"
                placeholder="Enter folder name"
                value={folderName}
                onChange={(e) => setFolderName(e.target.value)}
                autoFocus
                required
              />
            </div>

            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="flex gap-2 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button type="submit" className="flex-1">
                Create folder
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </Modal>
  );
}
