import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { createOfflineQueue } from "@/lib/galmee/offline-queue";
import { createSyncEngine } from "@/lib/galmee/offline-sync";
import { payRpcArgs, queuedAmount, QUEUEABLE_RPCS, toRpcArgs, waitingMark, waitingSkills } from "./offline-pay";

const ENROLLMENT = "7c9e6679-7425-40de-944b-e07fc1f90ae7";
const REF = "1b4e28ba-2fa1-41d2-883f-0016d3cca427";

describe("payRpcArgs", () => {
  it("maps the payment form to dr_pay arguments with the client_ref", () => {
    expect(payRpcArgs({ enrollment: ENROLLMENT, amount: "1500", method: "telebirr", reference: " TX12 ", clientRef: REF })).toEqual({
      p_enrollment: ENROLLMENT,
      p_amount: 1500,
      p_method: "telebirr",
      p_reference: "TX12",
      p_client_ref: REF,
    });
  });

  it("drops an empty reference and refuses a bad form", () => {
    expect(payRpcArgs({ enrollment: ENROLLMENT, amount: "10", method: "cash", reference: "", clientRef: REF })?.p_reference).toBeUndefined();
    expect(payRpcArgs({ enrollment: ENROLLMENT, amount: "0", method: "cash", clientRef: REF })).toBeNull();
    expect(payRpcArgs({ enrollment: ENROLLMENT, amount: "10", method: "gold", clientRef: REF })).toBeNull();
    expect(payRpcArgs({ enrollment: "x", amount: "10", method: "cash", clientRef: REF })).toBeNull();
  });

  it("reads a queued payment's amount", () => {
    expect(queuedAmount({ p_amount: 1500 })).toBe(1500);
    expect(queuedAmount({})).toBe(0);
  });
});

describe("offline payment", () => {
  it("waits on the phone when the network is gone and is sent once when it is back", async () => {
    const queue = createOfflineQueue({ dbName: `drv-test-${Math.random()}`, rpcs: QUEUEABLE_RPCS });
    let online = false;
    const seen: string[] = [];
    const engine = createSyncEngine({
      queue,
      isOnline: () => online,
      call: async (_rpc, args) => {
        seen.push(String(args.p_client_ref));
        return { data: "payment-1", error: null, status: 200 };
      },
    });
    const args = payRpcArgs({ enrollment: ENROLLMENT, amount: "500", method: "cash", clientRef: REF })!;
    expect((await engine.callOrQueue("dr_pay", args)).status).toBe("queued");
    online = true;
    await engine.replayNow();
    await engine.replayNow();
    expect(seen).toEqual([REF]);
    expect((await queue.counts()).pending).toBe(0);
  });
});

describe("lesson marks", () => {
  const entry = (p_status: string, state = "pending", p_lesson = "l1") => ({ rpc: "dr_mark_lesson", state, args: { p_lesson, p_status, p_label: "Liya", p_client_ref: REF } });

  it("sends only what the server call takes", () => {
    expect(toRpcArgs("dr_mark_lesson", entry("missed").args)).toEqual({ p_lesson: "l1", p_status: "missed" });
    expect(toRpcArgs("dr_pay", { p_amount: 5, p_client_ref: REF })).toEqual({ p_amount: 5, p_client_ref: REF });
  });
  it("shows the last mark that still waits for this lesson", () => {
    expect(waitingMark([entry("missed"), entry("attended"), entry("cancelled", "pending", "l2"), entry("cancelled", "dead")], "l1")).toBe("attended");
    expect(waitingMark([entry("attended", "dead")], "l1")).toBeNull();
  });
  it("keeps the skills last saved for a lesson, in teaching order", () => {
    const skills = (p_skills: string[], state = "pending") => ({ rpc: "dr_set_lesson_skills", state, args: { p_lesson: "l1", p_skills, p_label: "Liya", p_client_ref: REF } });
    expect(waitingSkills([skills(["gears"]), entry("attended"), skills(["parking", "mirrors", "flying"])], "l1")).toEqual(["mirrors", "parking"]);
    expect(waitingSkills([skills([])], "l1")).toEqual([]);
    expect(waitingSkills([skills(["gears"], "dead"), entry("attended")], "l1")).toBeNull();
    expect(toRpcArgs("dr_set_lesson_skills", skills(["gears"]).args)).toEqual({ p_lesson: "l1", p_skills: ["gears"] });
  });
});
