"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ExternalLink, FileText, ScanLine } from "lucide-react";
import { attachScanAction } from "@/actions/driving";
import { Sheet } from "@/components/galmee/sheet";
import { Button } from "@/components/ui/button";
import {
  compressScanPhoto,
  SCAN_BUCKET,
  SCAN_LINK_SECONDS,
  scanContentType,
  scanExtOf,
  scanPath,
  scanPlan,
  type ScanExt,
} from "@/lib/document-scan";
import { createClient } from "@/lib/supabase/client";

type Problem = "scanTooBig" | "scanBadType" | "scanFailed" | "scanOffline" | "scanViewFailed";

/**
 * Upload button for one paper on the student card. A photo is shrunk on the phone,
 * a PDF goes up as it is; the file lands in the school's private folder and is then
 * linked to the paper (which also marks it received).
 */
export function ScanUpload({ tenant, enrollment, kind, paper, hasScan }: { tenant: string; enrollment: string; kind: string; paper: string; hasScan: boolean }) {
  const t = useTranslations("student");
  const tErr = useTranslations("errors");
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  async function onFile(file: File | undefined) {
    if (!file) return;
    setProblem(null);
    setServerError(null);
    if (!navigator.onLine) return setProblem("scanOffline");
    const plan = scanPlan(file);
    if (plan === "too_big") return setProblem("scanTooBig");
    if (plan === "bad_type") return setProblem("scanBadType");
    setBusy(true);
    try {
      let body: Blob | null = file;
      let ext: ScanExt = "pdf";
      if (plan === "photo") {
        body = await compressScanPhoto(file);
        ext = "jpg";
      }
      if (!body) return setProblem("scanTooBig");
      const path = scanPath(tenant, enrollment, crypto.randomUUID(), ext);
      const supabase = createClient();
      const { error } = await supabase.storage.from(SCAN_BUCKET).upload(path, body, { contentType: scanContentType(ext), upsert: false });
      if (error) return setProblem("scanFailed");
      const result = await attachScanAction({ enrollment, kind, path });
      if (result?.error) {
        setServerError(result.error);
        // The scan is not linked to anything; owners and managers can remove it now, for staff the storage rule keeps it.
        await supabase.storage.from(SCAN_BUCKET).remove([path]);
        return;
      }
      startTransition(() => router.refresh());
    } catch {
      setProblem("scanFailed");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  const message = problem ? t(problem) : serverError ? tErr(serverError) : "";
  const label = hasScan ? t("scanReplace") : t("scanAdd");

  return (
    <div className="grid justify-items-end gap-1">
      <input
        ref={input}
        type="file"
        accept="image/*,application/pdf"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => onFile(e.target.files?.[0])}
      />
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="h-11 bg-card"
        disabled={busy}
        aria-busy={busy}
        aria-label={`${label}: ${paper}`}
        onClick={() => input.current?.click()}
      >
        <ScanLine aria-hidden="true" />
        {busy ? t("scanSaving") : label}
      </Button>
      <p className="max-w-56 text-right text-sm text-destructive" aria-live="polite">
        {message}
      </p>
    </div>
  );
}

type ViewState = { kind: "closed" } | { kind: "loading" } | { kind: "open"; url: string } | { kind: "error" };

/**
 * Opens a stored scan through a link that works for one minute. Photos open in a sheet;
 * for a PDF the link appears next to the button and opens in the phone's own viewer.
 */
export function ScanView({ path, paper, student }: { path: string; paper: string; student: string }) {
  const t = useTranslations("student");
  const [state, setState] = useState<ViewState>({ kind: "closed" });
  const isPdf = scanExtOf(path) === "pdf";
  async function open() {
    setState({ kind: "loading" });
    try {
      const { data, error } = await createClient().storage.from(SCAN_BUCKET).createSignedUrl(path, SCAN_LINK_SECONDS);
      if (error || !data?.signedUrl) return setState({ kind: "error" });
      setState({ kind: "open", url: data.signedUrl });
    } catch {
      setState({ kind: "error" });
    }
  }

  return (
    <div className="grid gap-1">
      <Button
        type="button"
        size="sm"
        variant="ghost"
        className="h-11 w-fit px-2 text-primary underline underline-offset-4"
        disabled={state.kind === "loading"}
        aria-label={`${t("scanView")}: ${paper}`}
        onClick={open}
      >
        <FileText aria-hidden="true" />
        {state.kind === "loading" ? t("scanOpening") : t("scanView")}
      </Button>
      <p className="text-sm text-destructive" aria-live="polite">
        {state.kind === "error" ? t("scanViewFailed") : ""}
      </p>
      {isPdf ? (
        state.kind === "open" ? (
          <a href={state.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm underline underline-offset-4">
            <ExternalLink className="size-4" aria-hidden="true" />
            {t("scanOpenPdf")}
          </a>
        ) : null
      ) : (
        <Sheet
          open={state.kind === "open"}
          onClose={() => setState({ kind: "closed" })}
          title={t("scanViewTitle", { paper, name: student })}
          closeLabel={t("scanClose")}
        >
          {state.kind === "open" ? (
            // eslint-disable-next-line @next/next/no-img-element -- one-minute private link, must not go through the image optimiser
            <img
              src={state.url}
              alt={t("scanViewAlt", { paper, name: student })}
              className="max-h-[70vh] w-full rounded-md border border-border object-contain"
              referrerPolicy="no-referrer"
            />
          ) : null}
        </Sheet>
      )}
    </div>
  );
}
