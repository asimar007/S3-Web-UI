const WRONG_KEYS = "AWS rejected these access keys. Check them in Edit credentials.";
const WRONG_REGION =
  "This bucket isn’t in the saved AWS region. Check the region in Edit credentials.";

const messages: Record<string, string> = {
  InvalidAccessKeyId: WRONG_KEYS,
  SignatureDoesNotMatch: WRONG_KEYS,
  AccessDenied:
    "AWS denied access. Check that these keys have permission for this bucket.",
  NoSuchBucket: "This bucket doesn’t exist. Check the bucket name.",
  InvalidBucketName: "The bucket name isn’t valid. Check the bucket name.",
  PermanentRedirect: WRONG_REGION,
  AuthorizationHeaderMalformed: WRONG_REGION,
};

/** Turns an AWS failure into something the user can act on. */
export function describeS3Error(error: unknown): {
  message: string;
  status: number;
} {
  const { name = "", code, message = "" } = (error ?? {}) as {
    name?: string;
    code?: string;
    message?: string;
  };
  const known =
    messages[name] ??
    // An unknown region has no S3 host. A malformed one never leaves the SDK.
    (code === "ENOTFOUND" || message.startsWith("Region not accepted")
      ? WRONG_REGION
      : undefined);
  return known
    ? { message: known, status: 400 }
    : { message: "The request failed. Please try again.", status: 502 };
}
