"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { useVault } from "@/components/vault-provider";

export default function DisconnectBucketModal({
  onClose,
}: {
  onClose: () => void;
}) {
  const { bucket, disconnect } = useVault();
  const [pending, setPending] = useState(false);

  async function confirm() {
    setPending(true);
    try {
      await disconnect();
      toast.success("Bucket disconnected");
      onClose();
    } catch (error) {
      console.error(error);
      toast.error("Could not disconnect the bucket. Your keys are still saved.");
      setPending(false);
    }
  }

  return (
    <Modal title="Disconnect bucket" onClose={onClose}>
      <Card className="text-left">
        <CardHeader>
          <CardTitle>Disconnect bucket</CardTitle>
          <CardDescription className="break-words">
            This deletes your encrypted AWS keys from S3 Buddy. The files in{" "}
            <span className="font-medium text-foreground">
              {bucket?.bucketName}
            </span>{" "}
            stay in your AWS account. To connect again, you’ll need your AWS
            keys.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1"
              autoFocus
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={confirm}
              disabled={pending}
              className="flex-1"
            >
              {pending && <Loader2 size={16} className="animate-spin" />}
              Disconnect
            </Button>
          </div>
        </CardContent>
      </Card>
    </Modal>
  );
}
