import { describe, expect, it } from "vitest";
import {
  fitWithin,
  isScanPathFor,
  SCAN_MAX_BYTES,
  scanContentType,
  scanExtOf,
  scanPath,
  scanPlan,
  smallestFittingJpeg,
} from "./document-scan";

const SCHOOL = "11111111-2222-4333-8444-555555555555";
const STUDENT = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";
const FILE = "99999999-8888-4777-8666-555555555555";

describe("scan paths", () => {
  it("builds the path the bucket policy expects", () => {
    expect(scanPath(SCHOOL, STUDENT, FILE, "jpg")).toBe(`${SCHOOL}/${STUDENT}/${FILE}.jpg`);
  });
  it("lower-cases the file id, as the policy only allows lowercase hex", () => {
    expect(scanPath(SCHOOL, STUDENT, FILE.toUpperCase(), "pdf")).toBe(`${SCHOOL}/${STUDENT}/${FILE}.pdf`);
  });
  it("accepts only this student's scans", () => {
    expect(isScanPathFor(scanPath(SCHOOL, STUDENT, FILE, "pdf"), STUDENT)).toBe(true);
    expect(isScanPathFor(scanPath(SCHOOL, SCHOOL, FILE, "pdf"), STUDENT)).toBe(false);
    expect(isScanPathFor(`${SCHOOL}/${STUDENT}/${FILE}.gif`, STUDENT)).toBe(false);
    expect(isScanPathFor(`../${SCHOOL}/${STUDENT}/${FILE}.jpg`, STUDENT)).toBe(false);
    expect(isScanPathFor(`${SCHOOL}/${STUDENT}/${FILE}.jpg/x`, STUDENT)).toBe(false);
    expect(isScanPathFor(`${SCHOOL}/${STUDENT}/name.jpg`, STUDENT)).toBe(false);
  });
  it("reads the kind back from the path", () => {
    expect(scanExtOf(scanPath(SCHOOL, STUDENT, FILE, "webp"))).toBe("webp");
    expect(scanExtOf("nope.pdf")).toBeNull();
    expect(scanContentType("pdf")).toBe("application/pdf");
    expect(scanContentType("jpg")).toBe("image/jpeg");
  });
});

describe("scanPlan", () => {
  it("sends a PDF as it is when it fits the bucket", () => {
    expect(scanPlan({ type: "application/pdf", size: SCAN_MAX_BYTES })).toBe("pdf");
    expect(scanPlan({ type: "application/pdf", size: SCAN_MAX_BYTES + 1 })).toBe("too_big");
  });
  it("shrinks any photo, whatever its size", () => {
    expect(scanPlan({ type: "image/heic", size: 9_000_000 })).toBe("photo");
    expect(scanPlan({ type: "image/png", size: 10 })).toBe("photo");
  });
  it("refuses other files", () => {
    expect(scanPlan({ type: "application/msword", size: 10 })).toBe("bad_type");
    expect(scanPlan({ type: "", size: 10 })).toBe("bad_type");
  });
});

describe("fitWithin", () => {
  it("scales the longest side down and keeps the shape", () => {
    expect(fitWithin(4000, 3000, 2000)).toEqual({ width: 2000, height: 1500 });
    expect(fitWithin(3000, 4000, 1024)).toEqual({ width: 768, height: 1024 });
  });
  it("never scales a small photo up", () => {
    expect(fitWithin(640, 480, 2000)).toEqual({ width: 640, height: 480 });
  });
});

describe("smallestFittingJpeg", () => {
  it("returns the first size and quality that fits", async () => {
    const tried: string[] = [];
    const blob = await smallestFittingJpeg(async (side, q) => {
      tried.push(`${side}@${q}`);
      return new Blob([new Uint8Array(side === 1600 && q === 0.7 ? 50 : 500)]);
    }, 100);
    expect(blob?.size).toBe(50);
    expect(tried).toEqual(["2000@0.85", "2000@0.7", "2000@0.55", "1600@0.85", "1600@0.7"]);
  });
  it("gives up with null when nothing fits", async () => {
    expect(await smallestFittingJpeg(async () => new Blob([new Uint8Array(500)]), 100)).toBeNull();
  });
});
