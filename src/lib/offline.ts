"use client";

import { createOfflineQueue, type OfflineQueue } from "@/lib/galmee/offline-queue";
import { createLateReplay } from "@/lib/galmee/late-replay";
import { createSyncEngine, type RpcCall, type SyncEngine } from "@/lib/galmee/offline-sync";
import { createClient } from "@/lib/supabase/client";
import { QUEUEABLE_RPCS, toRpcArgs } from "@/lib/offline-pay";

/** Says whether the school is read-only (unpaid after the grace days, or closed). Set by the signed-in frame. */
let writeLocked: () => boolean = () => false;
export function setWriteLock(check: (() => boolean) | null): void {
  writeLocked = check ?? (() => false);
}

let instance: { queue: OfflineQueue; engine: SyncEngine } | null = null;

/** One queue and one replay engine per browser tab. */
export function getOffline(): { queue: OfflineQueue; engine: SyncEngine } {
  if (instance) return instance;
  const supabase = createClient();
  const call: RpcCall = async (rpc, args) => {
    // The list in offline-pay.ts is the only way in; the queue refuses any other name.
    const { data, error, status } = await supabase.rpc(rpc as (typeof QUEUEABLE_RPCS)[number], toRpcArgs(rpc, args) as never);
    return { data, error, status };
  };
  // Money of an earlier day goes with the time it was taken, so it counts on that day.
  const replay = createLateReplay({
    call,
    late: async (args) => {
      const { data, error, status } = await supabase.rpc("replay_entry" as never, args as never);
      return { data, error, status };
    },
  });
  const queue = createOfflineQueue({ dbName: "galmee-driving-queue", rpcs: QUEUEABLE_RPCS });
  instance = { queue, engine: createSyncEngine({ queue, call, replay, isClosed: () => writeLocked() }) };
  return instance;
}
