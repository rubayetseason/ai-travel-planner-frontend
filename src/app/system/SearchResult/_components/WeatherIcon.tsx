import {
  AlertTriangle,
  Backpack,
  Camera,
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudRainWind,
  CloudSnow,
  CloudSun,
  Droplets,
  Moon,
  Shirt,
  Sun,
  Thermometer,
  Umbrella,
  Wind,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";
import type { WeatherIconKey, WeatherTipIcon } from "../_types/itinerary";

const WEATHER: Record<WeatherIconKey, { day: LucideIcon; night?: LucideIcon; color: string }> = {
  clear: { day: Sun, night: Moon, color: "text-amber-500" },
  partly: { day: CloudSun, night: CloudMoon, color: "text-amber-500" },
  cloudy: { day: Cloud, color: "text-slate-500" },
  fog: { day: CloudFog, color: "text-slate-400" },
  drizzle: { day: CloudDrizzle, color: "text-sky-500" },
  rain: { day: CloudRain, color: "text-blue-500" },
  "heavy-rain": { day: CloudRainWind, color: "text-blue-700" },
  snow: { day: CloudSnow, color: "text-cyan-500" },
  storm: { day: CloudLightning, color: "text-violet-600" },
};

export function WeatherIcon({
  icon,
  isDay = true,
  className,
}: {
  icon: WeatherIconKey;
  isDay?: boolean;
  className?: string;
}) {
  const entry = WEATHER[icon] ?? WEATHER.cloudy;
  const Icon = !isDay && entry.night ? entry.night : entry.day;
  return <Icon className={cn(entry.color, className)} aria-hidden />;
}

const TIP: Record<WeatherTipIcon, { icon: LucideIcon; color: string }> = {
  umbrella: { icon: Umbrella, color: "bg-blue-100 text-blue-600" },
  alert: { icon: AlertTriangle, color: "bg-rose-100 text-rose-600" },
  thermometer: { icon: Thermometer, color: "bg-orange-100 text-orange-600" },
  shirt: { icon: Shirt, color: "bg-violet-100 text-violet-600" },
  sun: { icon: Sun, color: "bg-amber-100 text-amber-600" },
  wind: { icon: Wind, color: "bg-teal-100 text-teal-600" },
  droplets: { icon: Droplets, color: "bg-sky-100 text-sky-600" },
  backpack: { icon: Backpack, color: "bg-emerald-100 text-emerald-600" },
  camera: { icon: Camera, color: "bg-pink-100 text-pink-600" },
};

export function TipIcon({ icon, className }: { icon: WeatherTipIcon; className?: string }) {
  const entry = TIP[icon] ?? TIP.backpack;
  const Icon = entry.icon;
  return (
    <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", entry.color, className)}>
      <Icon className="size-4.5" aria-hidden />
    </span>
  );
}
