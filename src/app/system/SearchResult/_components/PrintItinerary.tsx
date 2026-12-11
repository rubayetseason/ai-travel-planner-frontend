import { format } from "date-fns";

import { AiDventureAssets } from "@/assets";
import { CATEGORY_INFO, groupSlotsByDay, parseSlotId, ROLE_INFO, tripDate } from "../_lib/slots";
import type { UseItineraryStreamResult } from "@/lib/sse/itinerarySSE";
import type { SearchResultLocationState, SlotCategory, SlotPayload, WeatherReport } from "../_types/itinerary";
import { TipIcon, WeatherIcon } from "./WeatherIcon";

// Rendered only for print (hidden on screen). "Download PDF" calls
// window.print(); the browser's "Save as PDF" turns this into the document.
// Plain <img> (never lazy) so every photo is already loaded when printing.

const Photo = ({ src, category, className }: { src?: string | null; category: SlotCategory; className: string }) => {
  const { icon: Icon, tint } = CATEGORY_INFO[category];
  return src ? (
    <img
      src={src}
      alt=""
      className={`${className} object-cover`}
      onError={(e) => (e.currentTarget.style.visibility = "hidden")}
    />
  ) : (
    <div className={`${className} grid place-items-center bg-linear-to-br ${tint} text-white`}>
      <Icon className="size-6" />
    </div>
  );
};

const Details = ({ payload }: { payload: SlotPayload }) => {
  const bits = [
    typeof payload.rating === "number" ? `★ ${payload.rating.toFixed(1)}` : null,
    typeof payload.price === "number" ? `৳${payload.price}/night` : null,
    payload.tier ?? payload.attractionCategory ?? null,
    typeof payload.entryFee === "number" ? (payload.entryFee === 0 ? "Free entry" : `Entry ৳${payload.entryFee}`) : null,
    payload.duration ?? null,
    payload.openingHours ? `Open ${payload.openingHours}` : null,
  ].filter(Boolean);
  return <p className="text-[11px] font-medium text-teal-700">{bits.join("  ·  ")}</p>;
};

type PrintItineraryProps = {
  stream: UseItineraryStreamResult;
  trip: SearchResultLocationState;
  weather: WeatherReport | null;
};

const PrintItinerary = ({ stream, trip, weather }: PrintItineraryProps) => {
  const { order, slots, travelLeg } = stream;
  const { payload: req, startCityName, destinationCityName, destinationImageUrl, destinationDescription } = trip;
  const days = groupSlotsByDay(order);
  const sortedDays = Array.from(days.keys()).sort((a, b) => a - b);
  const hotel = slots.hotel?.payload;
  const weatherByDay = new Map((weather?.forecast ?? []).map((d) => [d.tripDay, d]));
  const start = tripDate(req.startDate, 1);
  const end = tripDate(req.startDate, req.days);
  const travellers = `${req.adults} adult${req.adults > 1 ? "s" : ""}${req.infants ? `, ${req.infants} infant${req.infants > 1 ? "s" : ""}` : ""}`;

  return (
    <div className="print-root hidden bg-white font-raleway text-slate-800 print:block">
      {/* Cover */}
      <section className="relative mb-6 overflow-hidden rounded-3xl">
        {destinationImageUrl ? (
          <img src={destinationImageUrl} alt="" className="h-64 w-full object-cover" />
        ) : (
          <div className="h-64 w-full bg-linear-to-br from-teal-400 via-sky-500 to-indigo-500" />
        )}
        <div className="absolute inset-0 bg-linear-to-t from-black/70 to-black/5" />
        <img src={AiDventureAssets.logos.whiteLogo} alt="Ai-Dventure" className="absolute left-6 top-5 h-8" />
        <div className="absolute inset-x-6 bottom-5 text-white">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-white/80">Your travel itinerary</p>
          <h1 className="font-comforter text-6xl leading-tight">{destinationCityName}</h1>
          <p className="text-sm text-white/90">
            {startCityName} → {destinationCityName} · {format(start, "d MMM")} – {format(end, "d MMM yyyy")} · {req.days} day
            {req.days > 1 ? "s" : ""} · {travellers}
          </p>
        </div>
      </section>

      {destinationDescription && <p className="mb-5 text-sm italic text-slate-600">{destinationDescription}</p>}

      {/* Summary */}
      <section className="mb-6 grid grid-cols-3 gap-3 text-sm">
        <div className="rounded-2xl bg-sky-50 p-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-sky-600">Getting there</p>
          <p className="mt-1 font-bold">{travelLeg?.mode ?? "—"}</p>
          <p className="text-xs text-slate-500">
            {typeof travelLeg?.timeInMinutes === "number" ? `About ${Math.round(travelLeg.timeInMinutes / 60)} hours` : ""}
          </p>
        </div>
        <div className="rounded-2xl bg-violet-50 p-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-violet-600">Trip style</p>
          <p className="mt-1 font-bold capitalize">{req.reason}</p>
          <p className="text-xs capitalize text-slate-500">{req.budget} budget</p>
        </div>
        <div className="rounded-2xl bg-amber-50 p-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-amber-600">Weather now</p>
          {weather ? (
            <p className="mt-1 flex items-center gap-2 font-bold">
              <WeatherIcon icon={weather.current.icon} isDay={weather.current.isDay} className="size-5" />
              {Math.round(weather.current.tempC)}°C · {weather.current.condition}
            </p>
          ) : (
            <p className="mt-1 text-xs text-slate-500">Unavailable</p>
          )}
          {weather && <p className="text-xs text-slate-500">Humidity {weather.current.humidity}%</p>}
        </div>
      </section>

      {/* Stay */}
      {hotel?.name && (
        <section className="print-avoid mb-6 flex gap-4 rounded-2xl border border-slate-200 p-4">
          <Photo src={hotel.imageUrl} category="hotel" className="h-28 w-40 shrink-0 rounded-xl" />
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-violet-600">Where you&apos;ll stay</p>
            <h2 className="text-lg font-bold">{hotel.name}</h2>
            <Details payload={hotel} />
            {hotel.description && <p className="mt-1 text-xs text-slate-600">{hotel.description}</p>}
          </div>
        </section>
      )}

      {/* Weather tips */}
      {weather && weather.tips.length > 0 && (
        <section className="print-avoid mb-6 rounded-2xl bg-teal-50/70 p-4">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-teal-700">Weather & packing tips</p>
          <ul className="grid grid-cols-2 gap-2">
            {weather.tips.map((tip, i) => (
              <li key={i} className="flex items-start gap-2 text-xs">
                <TipIcon icon={tip.icon} className="size-7" />
                <span className="pt-1">{tip.text}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Days */}
      {sortedDays.map((day) => {
        const w = weatherByDay.get(day);
        return (
          <section key={day} className="mb-6">
            <div className="print-avoid mb-3 flex items-center gap-3 border-b-2 border-teal-500 pb-2">
              <span className="grid size-9 place-items-center rounded-xl bg-teal-500 font-bold text-white">{day}</span>
              <div className="mr-auto">
                <h2 className="text-lg font-bold">Day {day}</h2>
                <p className="text-xs text-slate-500">{format(tripDate(req.startDate, day), "EEEE, d MMMM yyyy")}</p>
              </div>
              {w && (
                <span className="flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold">
                  <WeatherIcon icon={w.icon} className="size-4" /> {w.condition} · {Math.round(w.tempMaxC)}°/
                  {Math.round(w.tempMinC)}° · {w.precipitationChance ?? 0}% rain
                </span>
              )}
            </div>
            <div className="space-y-2.5">
              {(days.get(day) ?? []).map((meta) => {
                const role = parseSlotId(meta.slotId)?.role ?? "";
                const info = ROLE_INFO[role];
                const p = slots[meta.slotId]?.payload;
                if (meta.category === "rest") {
                  return (
                    <p key={meta.slotId} className="pl-[76px] text-xs italic text-indigo-600">
                      {info?.time} · Rest at the hotel
                    </p>
                  );
                }
                if (!p?.name) return null;
                return (
                  <div key={meta.slotId} className="print-avoid flex gap-3">
                    <div className="w-16 shrink-0 pt-1 text-right">
                      <p className="text-xs font-bold text-slate-900">{info?.time}</p>
                      <p className="text-[10px] uppercase text-slate-400">{info?.label}</p>
                    </div>
                    <Photo src={p.imageUrl} category={meta.category} className="h-20 w-28 shrink-0 rounded-lg" />
                    <div className="min-w-0">
                      <p className="text-sm font-bold">{p.name}</p>
                      <Details payload={p} />
                      {p.description && <p className="mt-0.5 text-[11px] leading-snug text-slate-600">{p.description}</p>}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}

      <p className="mt-8 border-t border-slate-200 pt-3 text-center text-[10px] text-slate-400">
        Planned with Ai-Dventure · AI travel planner · Weather by Open-Meteo, generated {format(new Date(), "d MMM yyyy, HH:mm")}
      </p>
    </div>
  );
};

export default PrintItinerary;
