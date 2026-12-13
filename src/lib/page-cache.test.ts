import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { forgetPages, shouldWarm, studentLinks, WARM_INTERVAL_MS, WARM_PATHS, WARM_STUDENT_LIMIT, warmPages } from "./page-cache";

const A = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";
const B = "11111111-2222-4333-8444-555555555555";

describe("shouldWarm", () => {
  it("never warms offline", () => {
    expect(shouldWarm(null, 1000, false)).toBe(false);
  });
  it("warms the first time online", () => {
    expect(shouldWarm(null, 1000, true)).toBe(true);
  });
  it("waits a minute between warms", () => {
    expect(shouldWarm(1000, 1000 + WARM_INTERVAL_MS - 1, true)).toBe(false);
    expect(shouldWarm(1000, 1000 + WARM_INTERVAL_MS, true)).toBe(true);
  });
});

describe("studentLinks", () => {
  it("finds each student card once, in page order", () => {
    const html = `<a href="/students/${A}">x</a><a href="/students/${B}">y</a>{"href":"/students/${A}"}`;
    expect(studentLinks(html)).toEqual([`/students/${A}`, `/students/${B}`]);
  });
  it("skips receipts, the new-student form and longer ids", () => {
    const html = `/students/new /students/${A}/payments/${B} /students/${B}0 /students/${A.toUpperCase()}`;
    expect(studentLinks(html)).toEqual([]);
  });
  it("stops at the limit", () => {
    const ids = Array.from({ length: 40 }, (_, i) => `aaaaaaaa-bbbb-4ccc-8ddd-${String(i).padStart(12, "0")}`);
    const html = ids.map((id) => `<a href="/students/${id}">`).join("");
    expect(studentLinks(html)).toHaveLength(WARM_STUDENT_LIMIT);
    expect(studentLinks(html, 2)).toEqual([`/students/${ids[0]}`, `/students/${ids[1]}`]);
  });
});

describe("service worker", () => {
  const sw = readFileSync(new URL("../../public/sw.js", import.meta.url), "utf8");
  it("warms the same pages", () => {
    expect(sw).toContain(`const WARM_PATHS = ${JSON.stringify(WARM_PATHS)};`);
    expect(sw).toContain(`const WARM_STUDENT_LIMIT = ${WARM_STUDENT_LIMIT};`);
  });
  it("uses the same student link pattern", () => {
    expect(sw).toContain(String.raw`/\/students\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(?![0-9a-f\/-])/g`);
  });
});

describe("warmPages", () => {
  it("does nothing without an active service worker", () => {
    expect(warmPages(null)).toBe(false);
  });
  it("sends the warm message", () => {
    const postMessage = vi.fn();
    expect(warmPages({ postMessage })).toBe(true);
    expect(postMessage).toHaveBeenCalledWith({ type: "warm" });
  });
});

describe("forgetPages", () => {
  it("deletes only page caches, keeping the app shell, and tells the worker", async () => {
    const deleted: string[] = [];
    const postMessage = vi.fn();
    const store = {
      keys: async () => ["galmee-shell-v1", "galmee-pages-v1", "galmee-pages-v0", "other"],
      delete: async (k: string) => (deleted.push(k), true),
    };
    await forgetPages(store, { postMessage });
    expect(deleted.sort()).toEqual(["galmee-pages-v0", "galmee-pages-v1"]);
    expect(postMessage).toHaveBeenCalledWith({ type: "forget-pages" });
  });
  it("copes with no Cache Storage and no worker", async () => {
    await expect(forgetPages(null, null)).resolves.toBeUndefined();
  });
});
