import { NextResponse } from "next/server";
import { GetBucketCorsCommand, PutBucketCorsCommand } from "@aws-sdk/client-s3";
import { mergeCorsRules } from "@/lib/cors";
import { withS3 } from "@/lib/s3-client";

export const POST = withS3(async (_request, { client, bucketName }) => {
  // Any failure other than "no rules yet" must stop here. Writing without
  // knowing the current rules would delete them.
  const current = await client
    .send(new GetBucketCorsCommand({ Bucket: bucketName }))
    .catch((error) => {
      if (error?.name === "NoSuchCORSConfiguration") return { CORSRules: [] };
      throw error;
    });

  await client.send(
    new PutBucketCorsCommand({
      Bucket: bucketName,
      CORSConfiguration: { CORSRules: mergeCorsRules(current.CORSRules) },
    }),
  );

  return NextResponse.json({ success: true });
});
