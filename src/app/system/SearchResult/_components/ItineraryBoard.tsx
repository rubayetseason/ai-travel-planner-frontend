import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Eye,
  Loader2,
  Moon,
  PartyPopper,
  RefreshCw,
  Sparkles,
  Star,
  Ticket,
  Wand2,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api/client";
import { replaceSlot } from "@/lib/api/itinerary";
import type { UseItineraryStreamResult } from "@/lib/sse/itinerarySSE";
import { cn } from "@/lib/utils";
import {
  bookedActivityIds,
  CATEGORY_INFO,
  formatTripDate,
  groupSlotsByDay,
  isChangeable,
  parseSlotId,
  ROLE_INFO,
} from "../_lib/slots";
import type { ForecastDay, SearchResultLocationState, SlotMeta, SlotState, WeatherReport } from "../_types/itinerary";
import ChangeSlotDialog from "./ChangeSlotDialog";
import PlaceImage from "./PlaceImage";
import PlacePreviewDialog from "./PlacePreviewDialog";
import { DayWeatherChip } from "./WeatherPanel";

type SlotCardProps = {
  meta: SlotMeta;
  slot?: SlotState;
  cityName: string;
  onChange: (request: string) => Promise<void>;
};

const SlotCard = ({ meta, slot, cityName, onChange }: SlotCardProps) => {
  const [previewOpen, setPreviewOpen] = useState(false);
  const [changeOpen, setChangeOpen] = useState(false);

  const status = slot?.status ?? "idle";
  const payload = slot?.payload;
  const { label, icon: CategoryIcon } = CATEGORY_INFO[meta.category];
  const role = parseSlotId(meta.slotId)?.role;
  const roleLabel = role ? ROLE_INFO[role]?.label : label;

  if (status === "idle" || !payload?.name) {
    return (
      <div
        className={cn(
          "flex items-center gap-4 rounded-2xl border p-4 transition-all duration-500",
          status === "failed" ? "animate-shake border-rose-200 bg-rose-50" : "border-dashed border-slate-200 bg-white/60"
        )}
      >
        <div className="size-16 shrink-0 animate-pulse rounded-xl bg-slate-100" />
        <div className="flex-1 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{roleLabel}</p>
          <div className="h-3 w-2/3 animate-pulse rounded bg-slate-100" />
        </div>
        {status === "pending" && <Loader2 className="size-5 animate-spin text-teal-500" />}
      </div>
    );
  }

  const pending = status === "pending";
  const failed = status === "failed";
  const success = status === "success";

  return (
    <div
      className={cn(
        "group flex flex-col overflow-hidden rounded-2xl border bg-white transition-all duration-500 sm:flex-row",
        success && "border-slate-200/80 shadow-sm hover:-translate-y-0.5 hover:shadow-md",
        pending && "border-teal-200 opacity-80",
        failed && "animate-shake border-rose-200 bg-rose-50/60"
      )}
    >
      <div className="relative h-40 w-full shrink-0 overflow-hidden sm:h-auto sm:w-44">
        <PlaceImage
          src={payload.imageUrl}
          alt={payload.name}
          category={meta.category}
          className="size-full transition-transform duration-700 group-hover:scale-105"
        />
        <span className="absolute left-2 top-2 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-slate-700 shadow-sm backdrop-blur">
          <CategoryIcon className="size-4" /> {label}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-teal-600">{roleLabel}</p>
            <h4 className="text-base font-bold leading-snug text-slate-900 sm:text-lg">{payload.name}</h4>
          </div>
          {pending && <Loader2 className="size-5 shrink-0 animate-spin text-teal-500" />}
          {success && <CheckCircle2 className="size-5 shrink-0 text-emerald-500" />}
          {failed && <AlertTriangle className="size-5 shrink-0 text-rose-500" />}
        </div>

        {failed && slot?.reason && (
          <p className="text-xs font-semibold text-rose-600">{slot.reason}. Trying another option...</p>
        )}

        <div className="flex flex-wrap gap-1.5 text-xs font-medium text-slate-600">
          {typeof payload.rating === "number" && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-amber-700">
              <Star className="size-3 fill-amber-400 text-amber-400" /> {payload.rating.toFixed(1)}
            </span>
          )}
          {typeof payload.price === "number" && (
            <span className="rounded-full bg-violet-50 px-2 py-0.5 text-violet-700">৳{payload.price}/night</span>
          )}
          {payload.tier && <span className="rounded-full bg-slate-100 px-2 py-0.5">{payload.tier}</span>}
          {payload.attractionCategory && (
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700">{payload.attractionCategory}</span>
          )}
          {typeof payload.entryFee === "number" && (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5">
              <Ticket className="size-3" /> {payload.entryFee === 0 ? "Free" : `৳${payload.entryFee}`}
            </span>
          )}
          {payload.duration && (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5">
              <Clock className="size-3" /> {payload.duration}
            </span>
          )}
        </div>

        {payload.description && <p className="line-clamp-2 text-sm text-slate-500">{payload.description}</p>}

        {success && (
          <div className="mt-auto flex flex-wrap gap-2 pt-1">
            <Button size="sm" variant="outline" className="rounded-full" onClick={() => setPreviewOpen(true)}>
              <Eye /> View place
            </Button>
            {isChangeable(meta.category) && (
              <Button
                size="sm"
                variant="ghost"
                className="rounded-full text-teal-700 hover:bg-teal-50 hover:text-teal-800"
                onClick={() => setChangeOpen(true)}
              >
                <Wand2 /> Change
              </Button>
            )}
          </div>
        )}
      </div>

      <PlacePreviewDialog
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        category={meta.category}
        payload={payload}
        cityName={cityName}
      />
      {isChangeable(meta.category) && (
        <ChangeSlotDialog
          open={changeOpen}
          onOpenChange={setChangeOpen}
          category={meta.category}
          currentName={payload.name}
          onSubmit={onChange}
        />
      )}
    </div>
  );
};

const AGENT_MESSAGES = [
  "Finding your perfect hotel...",
  "Choosing a delicious place to dine...",
  "Handpicking attractions that match your vibe...",
  "Checking the weather for your travel dates...",
  "Balancing your days with time to rest...",
  "Comparing prices to fit your budget...",
  "Mapping out the smoothest routes...",
  "Adding the finishing touches...",
];

const RotatingMessage = () => {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % AGENT_MESSAGES.length), 4500);
    return () => clearInterval(t);
  }, []);
  return (
    <p key={i} className="animate-fade-in-out mt-3 text-sm italic text-slate-500">
      {AGENT_MESSAGES[i]}
    </p>
  );
};

const RestRow = ({ done }: { done: boolean }) => (
  <div className="flex items-center gap-3 rounded-2xl bg-indigo-50/70 px-4 py-3 text-sm font-medium text-indigo-700">
    <Moon className="size-4" /> Rest at the hotel
    {done && <CheckCircle2 className="ml-auto size-4 text-emerald-500" />}
  </div>
);

type ItineraryBoardProps = {
  stream: UseItineraryStreamResult;
  trip: SearchResultLocationState;
  weather: WeatherReport | null;
  onRetry: () => void;
};

const ItineraryBoard = ({ stream, trip, weather, onRetry }: ItineraryBoardProps) => {
  const { order, slots, status, error, travelLeg, replaceSlotPayload } = stream;
  const { payload: request, startCityName, destinationCityName } = trip;

  const dayGroups = useMemo(() => groupSlotsByDay(order), [order]);
  const sortedDays = useMemo(() => Array.from(dayGroups.keys()).sort((a, b) => a - b), [dayGroups]);
  const weatherByDay = useMemo(
    () => new Map<number, ForecastDay>((weather?.forecast ?? []).map((d) => [d.tripDay, d])),
    [weather]
  );

  const bookable = order.filter((s) => s.category !== "travel" && s.category !== "rest");
  const booked = bookable.filter((s) => slots[s.slotId]?.status === "success").length;
  const progress = bookable.length ? Math.round((booked / bookable.length) * 100) : 0;

  // Auto-follow: the section holding the first unfinished slot is the "current"
  // one. When it moves on (day N done -> day N+1), smooth-scroll to it.
  const currentSection = useMemo(() => {
    const next = bookable.find((s) => slots[s.slotId]?.status !== "success");
    if (!next) return null;
    return next.slotId === "hotel" ? "hotel" : `day-${parseSlotId(next.slotId)?.day}`;
  }, [bookable, slots]);
  const lastScrolled = useRef<string | null>(null);
  useEffect(() => {
    if (status === "complete" || !currentSection || currentSection === lastScrolled.current) return;
    const first = lastScrolled.current === null;
    lastScrolled.current = currentSection;
    if (first && currentSection === "hotel") return; // already at the top
    document.getElementById(`section-${currentSection}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [currentSection, status]);

  const changeSlot = (meta: SlotMeta) => async (text: string) => {
    if (!isChangeable(meta.category)) return;
    const current = slots[meta.slotId]?.payload;
    try {
      const result = await replaceSlot({
        destinationCityId: request.destinationCityId,
        category: meta.category,
        currentId: current?.id,
        excludeIds: meta.category === "activity" ? bookedActivityIds(slots) : [],
        request: text,
        reason: request.reason,
        budget: request.budget,
        infants: request.infants,
      });
      replaceSlotPayload(meta.slotId, result.payload);
      toast.success(`Swapped in ${result.payload.name}`, { description: result.why ?? undefined });
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Couldn't update that part of the plan.");
      throw err;
    }
  };

  if (status === "aborted" || status === "error") {
    return (
      <div className="flex flex-col items-center gap-4 rounded-3xl border border-rose-200 bg-rose-50 p-10 text-center">
        <AlertTriangle className="size-10 text-rose-500" />
        <h3 className="text-xl font-bold text-slate-900">Planning didn&apos;t finish</h3>
        <p className="max-w-md text-sm text-rose-700">{error ?? "Something went wrong while generating your itinerary."}</p>
        <Button onClick={onRetry} className="gap-2 rounded-full">
          <RefreshCw className="size-4" /> Try Again
        </Button>
      </div>
    );
  }

  const hotelMeta = order.find((s) => s.slotId === "hotel");
  const TravelIcon = CATEGORY_INFO.travel.icon;

  return (
    <div className="space-y-8">
      {/* Live status */}
      <div className="sticky top-3 z-20 rounded-3xl bg-white/95 p-5 shadow-md ring-1 ring-black/5 backdrop-blur">
        <div className="flex items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            {status === "complete" ? (
              <>
                <PartyPopper className="size-5 text-emerald-500" /> Your itinerary is ready!
              </>
            ) : (
              <>
                <Sparkles className="size-5 animate-pulse text-teal-500" /> Your AI agent is planning live...
              </>
            )}
          </p>
          <span className="text-sm font-bold text-teal-600">{progress}%</span>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-linear-to-r from-teal-400 to-sky-500 transition-all duration-700"
            style={{ width: `${progress}%` }}
          />
        </div>
        {status !== "complete" && <RotatingMessage />}
      </div>

      {/* Getting there + stay */}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="flex flex-col justify-between rounded-3xl bg-linear-to-br from-sky-500 to-indigo-600 p-6 text-white shadow-sm">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/80">
            <TravelIcon className="size-4" /> Getting there
          </p>
          <div className="my-4 flex items-center gap-3 text-xl font-bold">
            <span>{startCityName}</span>
            <ArrowRight className="size-5 shrink-0" />
            <span>{destinationCityName}</span>
          </div>
          <div className="flex flex-wrap gap-2 text-sm">
            {travelLeg?.mode && <span className="rounded-full bg-white/20 px-3 py-1">By {travelLeg.mode}</span>}
            {typeof travelLeg?.timeInMinutes === "number" && (
              <span className="rounded-full bg-white/20 px-3 py-1">
                ~{Math.floor(travelLeg.timeInMinutes / 60)}h {travelLeg.timeInMinutes % 60 ? `${travelLeg.timeInMinutes % 60}m` : ""}
              </span>
            )}
          </div>
        </div>
        {hotelMeta && (
          <SlotCard
            meta={hotelMeta}
            slot={slots.hotel}
            cityName={destinationCityName}
            onChange={changeSlot(hotelMeta)}
          />
        )}
      </div>

      {/* Day by day */}
      {sortedDays.map((day) => {
        const dayWeather = weatherByDay.get(day);
        return (
          <article key={day} id={`section-day-${day}`} className="scroll-mt-36 rounded-3xl border border-[#e3ddcf] bg-[#ece7dc]/70 p-5 sm:p-7">
            <header className="mb-5 flex flex-wrap items-center gap-3">
              <span className="grid size-12 place-items-center rounded-2xl bg-linear-to-br from-teal-400 to-emerald-500 text-lg font-bold text-white shadow-sm">
                {day}
              </span>
              <div className="mr-auto">
                <h3 className="text-xl font-bold text-slate-900">Day {day}</h3>
                <p className="text-sm text-slate-500">{formatTripDate(request.startDate, day, "EEEE, d MMMM")}</p>
              </div>
              {dayWeather && <DayWeatherChip day={dayWeather} />}
            </header>

            <ol className="relative space-y-4 border-l-2 border-dashed border-slate-200 pl-6 sm:pl-8">
              {(dayGroups.get(day) ?? []).map((meta) => {
                const role = parseSlotId(meta.slotId)?.role ?? "";
                const info = ROLE_INFO[role];
                const RoleIcon = info?.icon ?? Clock;
                return (
                  <li key={meta.slotId} className="relative">
                    <span className="absolute -left-[37px] top-3 grid size-6 place-items-center rounded-full bg-white text-teal-600 ring-2 ring-teal-200 sm:-left-[45px]">
                      <RoleIcon className="size-3.5" />
                    </span>
                    {info && <p className="mb-1.5 text-xs font-bold text-slate-400">{info.time}</p>}
                    {meta.category === "rest" ? (
                      <RestRow done={slots[meta.slotId]?.status === "success"} />
                    ) : (
                      <SlotCard
                        meta={meta}
                        slot={slots[meta.slotId]}
                        cityName={destinationCityName}
                        onChange={changeSlot(meta)}
                      />
                    )}
                  </li>
                );
              })}
            </ol>
          </article>
        );
      })}
    </div>
  );
};

export default ItineraryBoard;
