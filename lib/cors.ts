import type { CORSRule } from "@aws-sdk/client-s3";
import { siteUrl } from "@/lib/site";

const RULE_ID = "s3-buddy";
const ALLOWED_ORIGINS = ["http://localhost:3000", siteUrl];

const ourRule: CORSRule = {
  ID: RULE_ID,
  AllowedHeaders: ["*"],
  AllowedMethods: ["GET", "PUT", "POST", "DELETE", "HEAD"],
  AllowedOrigins: ALLOWED_ORIGINS,
  ExposeHeaders: ["ETag"],
  MaxAgeSeconds: 3000,
};

// Earlier versions saved the rule without an ID, so match those by origin.
const isOurs = (rule: CORSRule) =>
  rule.ID === RULE_ID ||
  (!rule.ID && rule.AllowedOrigins?.join() === ALLOWED_ORIGINS.join());

/** S3 replaces the whole rule list on write, so keep every rule we don't own. */
export function mergeCorsRules(existing: CORSRule[] = []): CORSRule[] {
  return [...existing.filter((rule) => !isOurs(rule)), ourRule];
}
