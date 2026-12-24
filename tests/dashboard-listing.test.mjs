import { expect, test } from "bun:test";
import {
  filterItems,
  listItems,
} from "../components/file-explorer/dashboard/listing";
import { formatFileSize } from "../components/file-explorer/utils";

const file = (Key, Size, day = 1) => ({
  Key,
  Size,
  LastModified: `2026-01-0${day}T00:00:00Z`,
});
const root = {
  folders: ["images/"],
  files: [file("frame10.png", 0, 2), file("frame2.png", 1024)],
};
const children = {
  folders: ["images/raw/"],
  files: [file("images/", 0), file("images/photo.jpg", 20)],
};
const nested = { folders: [], files: [file("images/raw/photo.jpg", 10)] };
const contents = new Map([
  ["images/", children],
  ["images/raw/", nested],
]);
const sort = { by: "name", descending: false };
const expanded = new Set(contents.keys());

test("collapsed folders stay together and natural sort preserves empty files", () => {
  const items = listItems(root, contents, new Set(), sort);
  expect(items.map((i) => i.key)).toEqual([
    "images/",
    "frame2.png",
    "frame10.png",
  ]);
  expect(items[2].size).toBe(0);
});
test("inline expansion ignores folder markers and sums nested sizes once", () => {
  const items = listItems(root, contents, expanded, sort);
  expect(items.map((i) => i.depth)).toEqual([0, 1, 2, 1, 0, 0]);
  expect(items[0].size).toBe(30);
  expect(
    filterItems(items, " Photo.JPG ", "Files").map((i) => i.parent),
  ).toEqual(["images/raw/", "images/"]);
  expect(filterItems(items, "", "Folders")).toHaveLength(2);
});
test("unknown and partial descendants leave parent sizes unknown", () => {
  const partial = new Map([["images/", children]]);
  expect(listItems(root, partial, expanded, sort)[0].size).toBeNull();
  partial.set("images/raw/", { ...nested, nextToken: "more" });
  expect(listItems(root, partial, expanded, sort)[0].size).toBeNull();
});
test("size and date sorts preserve folder order and do not mutate source data", () => {
  const sorted = (by) =>
    listItems(root, contents, new Set(), { by, descending: true }).map(
      (i) => i.name,
    );
  expect(sorted("size")).toEqual(["images", "frame2.png", "frame10.png"]);
  expect(sorted("modified")).toEqual(["images", "frame10.png", "frame2.png"]);
  expect(root.files[0].Key).toBe("frame10.png");
  expect(formatFileSize(2 ** 40)).toBe("1 TB");
});
