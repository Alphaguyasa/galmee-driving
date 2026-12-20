import type { TrustChecklist } from "@/lib/galmee/trust";

/**
 * Claims checklist for the trust page of this app. A feature is `live` only when it has
 * shipped here and the evidence named next to it passes. Repo paths are checked by
 * `trust-claims.test.ts`; database facts are re-read before a feature is switched on.
 * When a pending feature ships, set it live in the same commit as its test.
 */
export const TRUST_CHECKLIST: TrustChecklist = {
  tenant_isolation: { live: true, evidence: "supabase/tests/core_rls_test.sql supabase/tests/dr_rls_test.sql" },
  // Driving words: scanned student documents can only be deleted by the owner or a manager (dr_document_files_test).
  staff_logins: {
    live: true,
    evidence: "src/components/galmee/staff.test.ts supabase/tests/dr_document_files_test.sql",
    text: {
      en: "You, and the staff you invite, each with their own login and limits. Scanned student documents (ID, medical certificate) can only be removed by the owner or a manager.",
      am: "እርስዎ እና እርስዎ የጋበዟቸው ሠራተኞች፣ እያንዳንዳቸው በራሳቸው መግቢያና ገደብ። የተማሪዎች የተቃኙ ሰነዶች (መታወቂያ፣ የጤና ምስክር ወረቀት) ሊወገዱ የሚችሉት በባለቤቱ ወይም በሥራ አስኪያጁ ብቻ ነው።",
      om: "Isin, fi hojjettoota isin affeertan, tokkoon tokkoon isaanii seensaa fi daangaa mataa isaaniitiin. Sanadoota barattootaa iskaan godhaman (waraqaa eenyummaa, ragaa fayyaa) abbaa qabeenyaa ykn hoggansa qofatu haquu danda'a.",
    },
  },
  ledger_no_edit: {
    live: true,
    evidence: "database: no UPDATE policy and no UPDATE grant on payments and the other core ledger tables (since 2026-11-17)",
  },
  // Owners can still delete a payment row (the deletion is written to the audit log). Not claimed until that is closed.
  ledger_no_delete: { live: false, evidence: "" },
  server_copy: { live: true, evidence: "src/lib/offline-pay.test.ts src/lib/galmee/offline-queue.test.ts" },
  sign_out_everywhere: { live: false, evidence: "" },
  // Only fee payments (dr_pay) wait on the phone here.
  offline_queue: {
    live: true,
    evidence: "src/lib/offline-pay.test.ts src/lib/galmee/offline-queue.test.ts src/lib/galmee/offline-sync.test.ts",
    text: {
      en: "You keep taking course payments. They are saved on the phone and sent when the network is back, each one only once.",
      am: "የኮርስ ክፍያ መቀበልዎን ይቀጥላሉ። ክፍያዎቹ በስልኩ ላይ ተቀምጠው ኔትወርክ ሲመለስ ይላካሉ፤ እያንዳንዱ አንድ ጊዜ ብቻ።",
      om: "Kaffaltii koorsii fudhachuu itti fuftu. Kaffaltiiwwan bilbila irratti kuufamanii yeroo neetworkiin deebi'u ergamu; tokkoon tokkoon isaa al tokko qofa.",
    },
  },
  nightly_backups: { live: false, evidence: "" },
  restore_drills: { live: false, evidence: "" },
  csv_export: { live: true, evidence: "src/lib/tenant-export.test.ts src/lib/xlsx.test.ts" },
  deletion_on_request: { live: false, evidence: "" },
  message_caps: { live: true, evidence: "notification sender: per-business daily cap, rows over the cap are skipped" },
  no_custody: { live: true, evidence: "the app records cash, Telebirr and bank payments; it has no payment collection code" },
  disclosure: { live: true, evidence: "src/lib/galmee/trust.test.ts src/app/.well-known/security.txt/route.ts" },
  monday_numbers: { live: false, evidence: "" },
};

/** Where security reports go (shown on the trust page and in security.txt). */
export const SECURITY_CONTACT = "alphaguyasa@gmail.com";
