import { useMemo } from "react";
import {
  AlertTriangle,
  BedDouble,
  CheckCircle2,
  Hotel,
  Loader2,
  MapPinned,
  RefreshCw,
  Route,
  UtensilsCrossed,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { UseItineraryStreamResult } from "@/lib/sse/itinerarySSE";
import type { SlotBoardStatus, SlotCategory, SlotMeta, SlotState } from "../_types/itinerary";

// slotId syntax (buildSlotSkeleton on the backend) is "leg" | "hotel" |
// "d<day>-<role>". Slots without a "d<n>-" prefix belong in the
// trip-summary header (leg/hotel are once-per-trip); everything else is
// grouped by its day number so the board can render one section per day,
// preserving each day's slot arrival order from the `plan` event.
const DAY_SLOT_PATTERN = /^d(\d+)-/;

function groupSlotsByDay(order: SlotMeta[]): Map<number, SlotMeta[]> {
  const groups = new Map<number, SlotMeta[]>();
  for (const slot of order) {
    const match = DAY_SLOT_PATTERN.exec(slot.slotId);
    if (!match) continue;
    const day = Number(match[1]);
    const existing = groups.get(day);
    if (existing) {
      existing.push(slot);
    } else {
      groups.set(day, [slot]);
    }
  }
  return groups;
}

const categoryIcon: Record<SlotCategory, typeof MapPinned> = {
  travel: Route,
  hotel: Hotel,
  activity: MapPinned,
  restaurant: UtensilsCrossed,
  rest: BedDouble,
};

const categoryLabel: Record<SlotCategory, string> = {
  travel: "Travel",
  hotel: "Hotel",
  activity: "Activity",
  restaurant: "Dining",
  rest: "Rest",
};

// idle -> skeleton pulse, pending -> reduced-opacity content + spinner,
// failed -> reason shown briefly with a shake, success -> full opacity,
// solid border. All transitions are plain Tailwind transition classes.
function statusClasses(status: SlotBoardStatus): string {
  switch (status) {
    case "idle":
      return "border-white/10 bg-white/5 opacity-50 animate-pulse";
    case "pending":
      return "border-white/20 bg-white/10 opacity-75";
    case "failed":
      return "border-rose-400/50 bg-rose-500/10 opacity-90 animate-shake";
    case "success":
      return "border-emerald-400/40 bg-emerald-500/10 opacity-100";
  }
}

type SlotCardProps = {
  meta: SlotMeta;
  slot?: SlotState;
};

const SlotCard = ({ meta, slot }: SlotCardProps) => {
  const status = slot?.status ?? "idle";
  const Icon = categoryIcon[meta.category];
  const payload = slot?.payload;

  const title =
    payload?.name ?? payload?.label ?? (status === "idle" ? "Waiting..." : "—");
  const subtitle =
    meta.category === "hotel" && typeof payload?.price === "number"
      ? `$${payload.price}/night`
      : meta.category === "activity" && typeof payload?.rating === "number"
        ? `Rated ${payload.rating}`
        : meta.category === "travel" && typeof payload?.mode === "string"
          ? payload.mode
          : undefined;

  return (
    <div
      className={cn(
        "flex min-h-[104px] flex-col justify-between gap-2 rounded-2xl border p-4 transition-all duration-500",
        statusClasses(status)
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-white/60">
          <Icon className="size-4" />
          {categoryLabel[meta.category]}
        </div>

        {status === "pending" && <Loader2 className="size-4 animate-spin text-white/70" />}
        {status === "success" && <CheckCircle2 className="size-4 text-emerald-400" />}
        {status === "failed" && <AlertTriangle className="size-4 text-rose-400" />}
      </div>

      <div>
        <p className="text-sm font-semibold text-white sm:text-base">{title}</p>
        {subtitle && <p className="mt-0.5 text-xs text-white/70">{subtitle}</p>}
        {status === "failed" && slot?.reason && (
          <p className="mt-1 text-xs font-medium text-rose-300">{slot.reason}</p>
        )}
      </div>
    </div>
  );
};

type ItineraryBoardProps = {
  stream: UseItineraryStreamResult;
  startCityName: string;
  destinationCityName: string;
  onRetry: () => void;
};

const ItineraryBoard = ({
  stream,
  startCityName,
  destinationCityName,
  onRetry,
}: ItineraryBoardProps) => {
  const { order, slots, narration, status, error, travelLeg } = stream;

  const headerSlots = useMemo(
    () => order.filter((slot) => slot.slotId === "leg" || slot.slotId === "hotel"),
    [order]
  );
  const dayGroups = useMemo(() => groupSlotsByDay(order), [order]);
  const sortedDays = useMemo(
    () => Array.from(dayGroups.keys()).sort((a, b) => a - b),
    [dayGroups]
  );

  const latestNarration = narration[narration.length - 1];

  if (status === "aborted" || status === "error") {
    return (
      <section className="mx-auto mb-16 w-full max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center gap-4 rounded-3xl border border-rose-400/30 bg-rose-500/10 p-8 text-center">
          <AlertTriangle className="size-10 text-rose-400" />
          <h3 className="text-xl font-semibold text-white">Planning didn&apos;t finish</h3>
          <p className="max-w-md text-sm text-rose-200">
            {error ?? "Something went wrong while generating your itinerary."}
          </p>
          <Button onClick={onRetry} className="gap-2">
            <RefreshCw className="size-4" />
            Try Again
          </Button>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto mb-16 w-full max-w-7xl px-4 sm:px-6 lg:px-8">
      {latestNarration && (
        <p
          key={narration.length}
          className="animate-fade-in-out mb-6 text-center text-sm font-medium text-cyan-200 sm:text-base"
        >
          {latestNarration}
        </p>
      )}

      {headerSlots.length > 0 && (
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {headerSlots.map((meta) => (
            <SlotCard key={meta.slotId} meta={meta} slot={slots[meta.slotId]} />
          ))}
        </div>
      )}

      {travelLeg?.mode && (
        <p className="mb-6 -mt-4 text-center text-xs text-white/50">
          {startCityName} → {destinationCityName} · {travelLeg.mode}
          {typeof travelLeg.timeInMinutes === "number"
            ? ` · ${travelLeg.timeInMinutes} min`
            : ""}
        </p>
      )}

      <div className="space-y-6 sm:space-y-8">
        {sortedDays.map((day) => (
          <article
            key={day}
            className="overflow-hidden rounded-3xl border border-white/12 bg-gradient-to-br from-slate-900/85 to-slate-950/70 p-5 shadow-xl sm:p-6 lg:p-8"
          >
            <span className="rounded-full border border-white/20 bg-white/5 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-white/85">
              Day {day}
            </span>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {(dayGroups.get(day) ?? []).map((meta) => (
                <SlotCard key={meta.slotId} meta={meta} slot={slots[meta.slotId]} />
              ))}
            </div>
          </article>
        ))}
      </div>

      {status === "complete" && (
        <p className="mt-8 text-center text-sm font-medium text-emerald-300">
          Your itinerary is ready.
        </p>
      )}
    </section>
  );
};

export default ItineraryBoard;
