import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Rejects ".." path segments. Dots inside a name, as in "a..b.txt", are fine. */
export function validateKey(key: string): boolean {
  return key !== "" && !key.split("/").includes("..");
}

/** Header value that saves `key` under its own name, in any language. */
export function attachmentHeader(key: string): string {
  // Headers can't carry raw Unicode or quotes, so use the RFC 5987 form.
  const name = encodeURIComponent(key.split("/").pop() || "download").replace(
    /['()*]/g,
    (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase(),
  );
  return `attachment; filename*=UTF-8''${name}`;
}
