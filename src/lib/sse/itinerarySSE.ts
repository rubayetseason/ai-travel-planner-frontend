import { useCallback, useEffect, useRef, useState } from "react";
import { fetchEventSource } from "@microsoft/fetch-event-source";

import type {
  ItineraryEvent,
  ItineraryRequestPayload,
  SlotMeta,
  SlotPayload,
  SlotState,
  StreamStatus,
  TravelLeg,
} from "@/app/system/SearchResult/_types/itinerary";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
const NARRATION_LIMIT = 8;

export interface UseItineraryStreamResult {
  order: SlotMeta[];
  slots: Record<string, SlotState>;
  narration: string[];
  status: StreamStatus;
  error: string | null;
  travelLeg: TravelLeg | null;
  /** Swap a booked slot's payload locally (after a "Change" request). */
  replaceSlotPayload: (slotId: string, payload: SlotPayload) => void;
}

/**
 * Opens (and owns the full lifecycle of) one POST /api/itinerary/generate
 * SSE run. A `null` payload is a no-op — used while the results page is
 * still resolving `location.state` on first paint.
 *
 * Every field below starts fresh on mount (React's normal useState
 * initializers) rather than being reset inside the effect — the caller is
 * expected to remount this hook's owning component per run (SearchResult
 * keys it on `location.key`) so a retry with an identical payload still
 * starts a clean run instead of merging with stale state from the last one.
 */
export function useItineraryStream(
  payload: ItineraryRequestPayload | null
): UseItineraryStreamResult {
  const [order, setOrder] = useState<SlotMeta[]>([]);
  const [slots, setSlots] = useState<Record<string, SlotState>>({});
  const [narration, setNarration] = useState<string[]>([]);
  const [status, setStatus] = useState<StreamStatus>("connecting");
  const [error, setError] = useState<string | null>(null);
  const [travelLeg, setTravelLeg] = useState<TravelLeg | null>(null);

  // Tracks whether `complete`/`aborted` was already received, so a normal
  // server-side stream close afterwards isn't mistaken for a dropped
  // connection.
  const terminalReceivedRef = useRef(false);

  useEffect(() => {
    if (!payload) {
      return;
    }

    terminalReceivedRef.current = false;

    // Cancelling this controller (on unmount / re-navigation) also tears
    // down the backend's in-flight agent run via its own `req.on('close')`.
    const controller = new AbortController();

    fetchEventSource(`${API_BASE_URL}/api/itinerary/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
      openWhenHidden: true,

      async onopen(response) {
        const contentType = response.headers.get("content-type") ?? "";
        if (response.ok && contentType.includes("text/event-stream")) {
          setStatus("streaming");
          return;
        }

        // A precondition failure (bad cities, no route, empty destination
        // data) comes back as plain JSON, not a stream — surface its
        // {error} message as a terminal error instead of trying to parse
        // SSE frames out of it.
        let message = `Request failed (${response.status})`;
        try {
          const body = await response.json();
          if (body && typeof body.error === "string") {
            message = body.error;
          }
        } catch {
          // keep the generic message
        }
        throw new Error(message);
      },

      onmessage(event) {
        if (!event.data) return;

        let parsed: ItineraryEvent;
        try {
          parsed = JSON.parse(event.data) as ItineraryEvent;
        } catch {
          return;
        }

        switch (parsed.type) {
          case "plan": {
            setOrder(parsed.slots);
            setTravelLeg(parsed.travelLeg ?? null);
            setSlots(() => {
              const next: Record<string, SlotState> = {};
              for (const slot of parsed.slots) {
                next[slot.slotId] = {
                  slotId: slot.slotId,
                  category: slot.category,
                  status: "idle",
                };
              }
              return next;
            });
            break;
          }

          case "state": {
            // Same object identity per slotId is preserved by React's
            // reconciliation via the `slotId` key on SlotCard — updating
            // the map entry in place is what keeps each card a stable DOM
            // node across idle -> pending -> failed -> success.
            setSlots((current) => ({
              ...current,
              [parsed.slotId]: {
                slotId: parsed.slotId,
                category: parsed.category,
                status: parsed.status,
                reason: parsed.reason,
                payload: parsed.payload,
              },
            }));
            break;
          }

          case "narration": {
            setNarration((current) => [...current, parsed.text].slice(-NARRATION_LIMIT));
            break;
          }

          case "complete": {
            terminalReceivedRef.current = true;
            setStatus("complete");
            break;
          }

          case "aborted": {
            terminalReceivedRef.current = true;
            setStatus("aborted");
            setError(parsed.reason ?? "Planning was aborted.");
            break;
          }

          default:
            // Forward-compatible: ignore event types this build doesn't know about.
            break;
        }
      },

      onclose() {
        if (!terminalReceivedRef.current) {
          setStatus("error");
          setError("Connection closed unexpectedly.");
        }
      },

      onerror(err) {
        setStatus("error");
        setError(err instanceof Error ? err.message : "Connection lost.");
        // fetchEventSource retries forever unless onerror throws; a single
        // agent run should fail once, not reconnect and restart planning.
        throw err;
      },
    }).catch(() => {
      // Terminal state was already recorded by onerror/onopen above; this
      // catch only exists so the rejected promise doesn't surface as an
      // unhandled rejection.
    });

    return () => {
      controller.abort();
    };
  }, [payload]);

  const replaceSlotPayload = useCallback((slotId: string, payload: SlotPayload) => {
    setSlots((current) =>
      current[slotId]
        ? { ...current, [slotId]: { ...current[slotId], status: "success", reason: undefined, payload } }
        : current
    );
  }, []);

  return { order, slots, narration, status, error, travelLeg, replaceSlotPayload };
}
