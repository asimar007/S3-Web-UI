import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db/connection";
import { users, userS3Credentials } from "@/lib/db/schema";

export async function POST(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { encryptedBlob, vaultSalt, awsRegion, bucketName } =
    await request.json();

  if (!encryptedBlob || !vaultSalt || !awsRegion || !bucketName) {
    return NextResponse.json(
      { error: "All fields are required" },
      { status: 400 },
    );
  }

  const updatedAt = new Date();
  const [user] = await db
    .insert(users)
    .values({ clerkUserId: userId })
    .onConflictDoUpdate({ target: users.clerkUserId, set: { updatedAt } })
    .returning({ id: users.id });

  const vault = { encryptedBlob, vaultSalt, awsRegion, bucketName };
  await db
    .insert(userS3Credentials)
    .values({ userId: user.id, ...vault })
    .onConflictDoUpdate({
      target: userS3Credentials.userId,
      set: { ...vault, updatedAt },
    });

  return NextResponse.json({ success: true });
}
