/**
 * Scanned student papers (ID card, photo, medical and education certificates).
 * Files live in the private `dr-documents` bucket at `<school>/<student>/<uuid>.<ext>`;
 * the bucket refuses anything over 3 MB or not JPEG, PNG, WebP or PDF, and
 * `dr_attach_document` checks the path again before linking it to the paper.
 * Photos are shrunk on the phone to a JPEG of at most 1 MB so they upload on a slow line;
 * PDFs go up as they are.
 */

export const SCAN_BUCKET = "dr-documents";
/** The bucket's own limit. */
export const SCAN_MAX_BYTES = 3 * 1024 * 1024;
/** What a phone photo is shrunk to before upload. */
export const SCAN_PHOTO_MAX_BYTES = 1024 * 1024;
/** A signed link to a scan works this long; it is never kept on the page after use. */
export const SCAN_LINK_SECONDS = 60;

export type ScanExt = "jpg" | "png" | "webp" | "pdf";

const CONTENT_TYPES: Record<ScanExt, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  pdf: "application/pdf",
};

/** Longest side tried first, then smaller, until the JPEG fits. Text on a certificate stays readable at 1600. */
const SIDES = [2000, 1600, 1280, 1024] as const;
const QUALITIES = [0.85, 0.7, 0.55] as const;

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const PATH = new RegExp(`^(${UUID})/(${UUID})/${UUID}\\.(jpg|png|webp|pdf)$`);

export function scanContentType(ext: ScanExt): string {
  return CONTENT_TYPES[ext];
}

/** `<school>/<student>/<uuid>.<ext>`: the only shape the bucket policy and `dr_attach_document` accept. */
export function scanPath(tenant: string, enrollment: string, id: string, ext: ScanExt): string {
  return `${tenant}/${enrollment}/${id.toLowerCase()}.${ext}`;
}

/** True when `path` is a scan path for this student (the school is checked again by the database). */
export function isScanPathFor(path: string, enrollment: string): boolean {
  const m = PATH.exec(path);
  return m !== null && m[2] === enrollment;
}

/** The file's kind from its path, so the viewer knows whether to show an image or open a PDF. */
export function scanExtOf(path: string): ScanExt | null {
  const m = PATH.exec(path);
  return m ? (m[3] as ScanExt) : null;
}

/** What to do with a picked file: send a PDF as it is, shrink a photo, or refuse it. */
export function scanPlan(file: { type: string; size: number }): "pdf" | "photo" | "too_big" | "bad_type" {
  if (file.type === "application/pdf") return file.size <= SCAN_MAX_BYTES ? "pdf" : "too_big";
  if (file.type.startsWith("image/")) return "photo";
  return "bad_type";
}

/** Scales width x height down so the longest side is at most `max` (never scales up). */
export function fitWithin(width: number, height: number, max: number): { width: number; height: number } {
  const longest = Math.max(width, height);
  if (longest <= max) return { width: Math.round(width), height: Math.round(height) };
  const scale = max / longest;
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/**
 * Tries sizes and qualities from best to smallest and returns the first JPEG that fits.
 * `encode` draws the image with the given longest side and quality and returns the blob.
 */
export async function smallestFittingJpeg(
  encode: (maxSide: number, quality: number) => Promise<Blob | null>,
  maxBytes = SCAN_PHOTO_MAX_BYTES,
): Promise<Blob | null> {
  for (const side of SIDES) {
    for (const quality of QUALITIES) {
      const blob = await encode(side, quality);
      if (blob && blob.size <= maxBytes) return blob;
    }
  }
  return null;
}

/** Browser only: turns a camera photo into an upright JPEG of at most 1 MB, or null when it cannot. */
export async function compressScanPhoto(file: Blob): Promise<Blob | null> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    return await smallestFittingJpeg(async (maxSide, quality) => {
      const { width, height } = fitWithin(bitmap.width, bitmap.height, maxSide);
      canvas.width = width;
      canvas.height = height;
      // White under transparent PNGs, so a scanned page does not turn black as a JPEG.
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(bitmap, 0, 0, width, height);
      return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    });
  } finally {
    bitmap.close();
  }
}
