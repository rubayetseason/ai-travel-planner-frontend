import { format, parseISO } from "date-fns";
import { CloudOff, Droplets, Sparkles, Thermometer, Umbrella, Wind } from "lucide-react";

import { cn } from "@/lib/utils";
import { TipIcon, WeatherIcon } from "./WeatherIcon";
import type { ForecastDay, WeatherReport } from "../_types/itinerary";

type WeatherPanelProps = {
  weather: WeatherReport | null;
  loading: boolean;
  error: string | null;
};

/** Small per-day badge for Day section headers. */
export const DayWeatherChip = ({ day, className }: { day: ForecastDay; className?: string }) => (
  <span
    className={cn(
      "inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 shadow-xs",
      className
    )}
    title={day.condition}
  >
    <WeatherIcon icon={day.icon} className="size-4" />
    {Math.round(day.tempMaxC)}° / {Math.round(day.tempMinC)}°
    {(day.precipitationChance ?? 0) > 0 && (
      <span className="inline-flex items-center gap-0.5 text-blue-600">
        <Umbrella className="size-3" />
        {day.precipitationChance}%
      </span>
    )}
  </span>
);

const WeatherPanel = ({ weather, loading, error }: WeatherPanelProps) => {
  if (loading) {
    return (
      <div className="space-y-3 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-black/5">
        <div className="h-5 w-32 animate-pulse rounded bg-slate-200" />
        <div className="h-20 animate-pulse rounded-2xl bg-slate-100" />
        <div className="h-16 animate-pulse rounded-2xl bg-slate-100" />
      </div>
    );
  }

  if (error || !weather) {
    return (
      <div className="flex items-center gap-3 rounded-3xl bg-white p-5 text-sm text-slate-500 shadow-sm ring-1 ring-black/5">
        <CloudOff className="size-6 text-slate-400" />
        {error ?? "Weather is unavailable right now."}
      </div>
    );
  }

  const { current, forecast, tips, city, missingDays } = weather;

  return (
    <div className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-black/5">
      <div className="bg-linear-to-br from-sky-400 via-sky-500 to-indigo-500 p-5 text-white">
        <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-white/80">
          <span>Live weather · {city.name}</span>
          <span className="inline-flex items-center gap-1">
            <span className="size-2 animate-pulse rounded-full bg-emerald-300" /> Now
          </span>
        </div>
        <div className="mt-3 flex items-center gap-4">
          <span className="grid size-16 place-items-center rounded-2xl bg-white/95 shadow-md">
            <WeatherIcon icon={current.icon} isDay={current.isDay} className="size-10" />
          </span>
          <div>
            <p className="text-4xl font-bold leading-none">{Math.round(current.tempC)}°C</p>
            <p className="mt-1 text-sm text-white/90">{current.condition}</p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
          <span className="flex flex-col items-center gap-1 rounded-xl bg-white/15 py-2">
            <Thermometer className="size-4" /> Feels {Math.round(current.feelsLikeC)}°
          </span>
          <span className="flex flex-col items-center gap-1 rounded-xl bg-white/15 py-2">
            <Droplets className="size-4" /> {current.humidity}% humid
          </span>
          <span className="flex flex-col items-center gap-1 rounded-xl bg-white/15 py-2">
            <Wind className="size-4" /> {Math.round(current.windSpeedKmh)} km/h
          </span>
        </div>
      </div>

      <div className="space-y-5 p-5">
        <div>
          <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">Forecast for your trip</h4>
          {forecast.length === 0 ? (
            <p className="text-sm text-slate-500">Your dates are beyond the 16-day forecast window.</p>
          ) : (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {forecast.map((day) => (
                <div
                  key={day.date}
                  className="flex min-w-[78px] flex-col items-center gap-1 rounded-2xl border border-slate-100 bg-slate-50 px-2 py-3 text-center"
                  title={day.condition}
                >
                  <span className="text-[11px] font-bold text-slate-700">Day {day.tripDay}</span>
                  <span className="text-[10px] text-slate-500">{format(parseISO(day.date), "EEE d")}</span>
                  <WeatherIcon icon={day.icon} className="my-1 size-7" />
                  <span className="text-xs font-semibold text-slate-800">
                    {Math.round(day.tempMaxC)}° <span className="font-normal text-slate-400">{Math.round(day.tempMinC)}°</span>
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-blue-600">
                    <Umbrella className="size-3" /> {day.precipitationChance ?? 0}%
                  </span>
                </div>
              ))}
            </div>
          )}
          {missingDays > 0 && forecast.length > 0 && (
            <p className="mt-2 text-[11px] text-slate-400">
              {missingDays} later day{missingDays > 1 ? "s are" : " is"} beyond the forecast window.
            </p>
          )}
        </div>

        <div>
          <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
            <Sparkles className="size-3.5 text-teal-500" /> AI travel tips
          </h4>
          <ul className="space-y-2.5">
            {tips.map((tip, i) => (
              <li key={i} className="flex items-start gap-3 text-sm leading-snug text-slate-700">
                <TipIcon icon={tip.icon} />
                <span className="pt-1">{tip.text}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default WeatherPanel;
