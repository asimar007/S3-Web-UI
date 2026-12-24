import { Database, Globe } from "lucide-react";
import { BucketConfig } from "./types";

export default function BucketInfo({
  bucketInfo,
}: {
  bucketInfo: BucketConfig | null;
}) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1">
      <div className="flex min-w-0 items-center gap-2">
        <Database className="size-5 shrink-0" strokeWidth={1.7} />
        <span
          className="truncate font-medium tracking-tight"
          title={bucketInfo?.bucketName}
        >
          {bucketInfo?.bucketName ?? "Loading…"}
        </span>
      </div>
      {bucketInfo && (
        <span className="stamp flex items-center gap-1.5 text-muted-foreground">
          <Globe size={13} /> {bucketInfo.awsRegion}
        </span>
      )}
    </div>
  );
}
