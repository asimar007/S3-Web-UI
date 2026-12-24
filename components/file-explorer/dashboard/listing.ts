import type { S3Response } from "../types";

export type Item = {
  key: string;
  name: string;
  parent: string;
  depth: number;
  folder: boolean;
  size: number | null;
  modified?: string;
};

export const sortLabels = {
  name: "Name",
  size: "Size",
  modified: "Last modified",
};
export type Sort = { by: keyof typeof sortLabels; descending: boolean };
export type Filter = "All items" | "Folders" | "Files";

const names = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

function compare(a: Item, b: Item, sort: Sort) {
  if (a.folder !== b.folder) return a.folder ? -1 : 1;
  const order = sort.descending ? -1 : 1;
  if (sort.by === "size") {
    if ((a.size === null) !== (b.size === null))
      return a.size === null ? 1 : -1;
    const delta = (a.size ?? 0) - (b.size ?? 0);
    if (delta) return delta * order;
  }
  if (sort.by === "modified" && a.modified && b.modified) {
    const delta = Date.parse(a.modified) - Date.parse(b.modified);
    if (delta) return delta * order;
  }
  return names.compare(a.name, b.name) * (sort.by === "name" ? order : 1);
}

// Keep every subtree together. Count file bytes once, even when several
// ancestors are expanded. An unopened folder has no known size.
export function listItems(
  root: S3Response,
  contents: Map<string, S3Response>,
  expanded: Set<string>,
  sort: Sort,
) {
  const items: Item[] = [];
  const sizes = new Map<string, number | null>();
  function folderSize(key: string): number | null {
    if (sizes.has(key)) return sizes.get(key) ?? null;
    const listing = contents.get(key);
    if (!listing || listing.nextToken) return null;
    sizes.set(key, null);
    let size = listing.files.reduce((sum, file) => sum + file.Size, 0);
    for (const subfolder of listing.folders) {
      const nested = folderSize(subfolder);
      if (nested === null) return null;
      size += nested;
    }
    sizes.set(key, size);
    return size;
  }
  function visit(scope: S3Response, parent: string, depth: number) {
    const siblings: Item[] = [];
    for (const key of scope.folders) {
      if (key === parent || !key.startsWith(parent)) continue;

      siblings.push({
        key,
        parent,
        depth,
        name: key.slice(parent.length, -1),
        folder: true,
        size: folderSize(key),
      });
    }
    for (const file of scope.files) {
      if (file.Key === parent || file.Key.endsWith("/")) continue;
      siblings.push({
        key: file.Key,
        parent,
        depth,
        name: file.Key.slice(parent.length),
        folder: false,
        size: file.Size,
        modified: file.LastModified,
      });
    }
    for (const item of siblings.sort((a, b) => compare(a, b, sort))) {
      items.push(item);
      const nested =
        item.folder && expanded.has(item.key) && contents.get(item.key);
      if (nested) visit(nested, item.key, depth + 1);
    }
  }
  visit(root, "", 0);
  return items;
}

export function filterItems(items: Item[], query: string, type: Filter) {
  const term = query.trim().toLowerCase();
  return items.filter(
    (item) =>
      (type === "All items" || item.folder === (type === "Folders")) &&
      item.name.toLowerCase().includes(term),
  );
}
