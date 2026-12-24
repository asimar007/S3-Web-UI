import { NextRequest, NextResponse } from "next/server";
import { S3Client } from "@aws-sdk/client-s3";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db/connection";
import { users, userS3Credentials } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { describeS3Error } from "@/lib/s3-error";

export interface S3Context {
  client: S3Client;
  bucketName: string;
}

// Clients can't be shared, since each carries one user's keys. Their network
// layer holds no keys, and sharing it reuses open connections.
const { requestHandler } = new S3Client({}).config;

type S3Handler = (
  request: NextRequest,
  s3: S3Context,
) => Promise<Response> | Response;

/**
 * Wraps a route handler with Clerk auth and per-request S3 client construction.
 * AWS keys arrive in headers (zero-knowledge); region and bucket come from the DB.
 * Handler failures become JSON errors, so the client can always show a reason.
 */
export function withS3(handler: S3Handler) {
  return async (request: NextRequest) => {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const accessKeyId = request.headers.get("x-aws-access-key-id");
    const secretAccessKey = request.headers.get("x-aws-secret-access-key");
    if (!accessKeyId || !secretAccessKey) {
      return NextResponse.json(
        { error: "No S3 credentials found. Please set up your AWS credentials." },
        { status: 404 },
      );
    }

    try {
      const result = await db
        .select({
          awsRegion: userS3Credentials.awsRegion,
          bucketName: userS3Credentials.bucketName,
        })
        .from(users)
        .innerJoin(userS3Credentials, eq(users.id, userS3Credentials.userId))
        .where(eq(users.clerkUserId, userId))
        .limit(1);

      if (result.length === 0) {
        return NextResponse.json(
          { error: "No S3 credentials found. Please set up your AWS credentials." },
          { status: 404 },
        );
      }

      const { awsRegion, bucketName } = result[0];

      // Another tab may have switched buckets. Never act on the wrong one.
      const expected = request.headers.get("x-s3-bucket");
      if (expected !== null && expected !== encodeURIComponent(bucketName)) {
        return NextResponse.json(
          { error: "Your connected bucket changed. Reload the page." },
          { status: 409 },
        );
      }

      const client = new S3Client({
        region: awsRegion,
        credentials: { accessKeyId, secretAccessKey },
        requestHandler,
      });

      return await handler(request, { client, bucketName });
    } catch (error) {
      // Log only name and message: AWS error objects also carry the access key ID.
      const { name, message } = error as Error;
      console.error("S3 request failed for user:", userId, name, message);
      const failure = describeS3Error(error);
      return NextResponse.json(
        { error: failure.message },
        { status: failure.status },
      );
    }
  };
}
