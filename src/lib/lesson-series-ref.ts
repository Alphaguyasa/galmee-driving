import { createHash } from "node:crypto";

/** One steady reference per lesson of a series, so sending the same form again books nothing twice. The first keeps the form's own. */
export function seriesRef(formRef: string, index: number): string {
  if (index === 0) return formRef;
  const h = createHash("sha256").update(`${formRef}:${index}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
}
