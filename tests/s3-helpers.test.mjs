import { expect, test } from "bun:test";
import { mergeCorsRules } from "../lib/cors";
import { describeS3Error } from "../lib/s3-error";
import { attachmentHeader, validateKey } from "../lib/utils";

test("CORS setup keeps other sites' rules and never repeats ours", () => {
  const site = { AllowedOrigins: ["https://shop.example"], AllowedMethods: ["GET"] };
  const once = mergeCorsRules([site]);
  expect(once).toHaveLength(2);
  expect(once[0]).toBe(site);
  expect(mergeCorsRules(once)).toEqual(once);
  // Rules saved by earlier versions have no ID.
  const { ID, ...legacy } = once[1];
  expect(mergeCorsRules([legacy, site])).toEqual(once);
  expect(mergeCorsRules()).toHaveLength(1);
});

test("only a whole '..' segment is rejected", () => {
  for (const key of ["notes..old.txt", "a/b..c/d", "...", "a/", "x"])
    expect(validateKey(key)).toBe(true);
  for (const key of ["", "..", "../a", "a/../b", "a/.."])
    expect(validateKey(key)).toBe(false);
});

test("download names survive any language and stay a safe header", () => {
  const names = ["résumé.pdf", "फ़ोटो.jpg", "Shot 3.04\u202fPM.png", `a"b'(c)*;\r\nX: y.txt`];
  for (const name of names) {
    const header = attachmentHeader(`folder/${name}`);
    expect(header).toMatch(/^attachment; filename\*=UTF-8''[\w.!~%-]+$/);
    expect(decodeURIComponent(header.split("''")[1])).toBe(name);
  }
  expect(attachmentHeader("folder/")).toEndWith("''download");
});

test("AWS failures become useful messages", () => {
  expect(describeS3Error({ name: "InvalidAccessKeyId" }).message).toMatch("access keys");
  expect(describeS3Error({ name: "NoSuchBucket" }).status).toBe(400);
  expect(describeS3Error({ name: "PermanentRedirect" }).message).toMatch("region");
  expect(describeS3Error({ code: "ENOTFOUND" }).message).toMatch("region");
  const unknown = describeS3Error(new Error("secret internals"));
  expect(unknown.status).toBe(502);
  expect(unknown.message).not.toContain("secret");
});
