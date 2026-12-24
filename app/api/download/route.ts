import { NextResponse } from "next/server";
import { GetObjectCommand, HeadObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { withS3 } from "@/lib/s3-client";
import { attachmentHeader, validateKey } from "@/lib/utils";

export const GET = withS3(async (request, { client, bucketName }) => {
  const key = request.nextUrl.searchParams.get("key");
  if (!key || !validateKey(key)) {
    return NextResponse.json(
      { error: "Invalid key or path traversal attempt" },
      { status: 400 },
    );
  }

  // The browser hides S3's error page, so find a missing or forbidden file now.
  await client.send(new HeadObjectCommand({ Bucket: bucketName, Key: key }));

  const url = await getSignedUrl(
    client,
    new GetObjectCommand({
      Bucket: bucketName,
      Key: key,
      ResponseContentDisposition: attachmentHeader(key),
    }),
    { expiresIn: 300 },
  );

  return NextResponse.json({ url });
});
