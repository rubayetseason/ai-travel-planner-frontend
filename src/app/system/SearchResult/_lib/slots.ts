import { addDays, format, parseISO } from "date-fns";
import {
  BedDouble,
  Coffee,
  Hotel,
  MapPinned,
  Moon,
  Route,
  Sun,
  Sunrise,
  Sunset,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";

import type { SlotCategory, SlotMeta, SlotState } from "../_types/itinerary";

// slotId syntax (backend buildSlotSkeleton): "leg" | "hotel" | "d<day>-<role>".
const DAY_SLOT_PATTERN = /^d(\d+)-(\w+)$/;

export function parseSlotId(slotId: string): { day: number; role: string } | null {
  const match = DAY_SLOT_PATTERN.exec(slotId);
  return match ? { day: Number(match[1]), role: match[2] } : null;
}

/** Day number -> that day's slots, in plan order. Header slots (leg/hotel) are skipped. */
export function groupSlotsByDay(order: SlotMeta[]): Map<number, SlotMeta[]> {
  const groups = new Map<number, SlotMeta[]>();
  for (const slot of order) {
    const parsed = parseSlotId(slot.slotId);
    if (!parsed) continue;
    groups.set(parsed.day, [...(groups.get(parsed.day) ?? []), slot]);
  }
  return groups;
}

// Suggested clock times keep the day readable; the backend only fixes order.
export const ROLE_INFO: Record<string, { label: string; time: string; icon: LucideIcon }> = {
  breakfast: { label: "Breakfast", time: "08:00", icon: Coffee },
  morning: { label: "Morning", time: "09:30", icon: Sunrise },
  lunch: { label: "Lunch", time: "13:00", icon: UtensilsCrossed },
  afternoon: { label: "Afternoon", time: "14:30", icon: Sun },
  evening: { label: "Evening", time: "17:30", icon: Sunset },
  dinner: { label: "Dinner", time: "20:00", icon: UtensilsCrossed },
  rest: { label: "Night", time: "22:00", icon: Moon },
};

export const CATEGORY_INFO: Record<SlotCategory, { label: string; icon: LucideIcon; tint: string }> = {
  travel: { label: "Travel", icon: Route, tint: "from-sky-400 to-indigo-500" },
  hotel: { label: "Stay", icon: Hotel, tint: "from-violet-400 to-fuchsia-500" },
  activity: { label: "Explore", icon: MapPinned, tint: "from-emerald-400 to-teal-500" },
  restaurant: { label: "Dining", icon: UtensilsCrossed, tint: "from-amber-400 to-orange-500" },
  rest: { label: "Rest", icon: BedDouble, tint: "from-slate-300 to-slate-400" },
};

export function tripDate(startDate: string, day: number): Date {
  return addDays(parseISO(startDate), day - 1);
}

export function formatTripDate(startDate: string, day: number, pattern = "EEE, d MMM"): string {
  return format(tripDate(startDate, day), pattern);
}

export function isChangeable(category: SlotCategory): category is "hotel" | "activity" | "restaurant" {
  return category === "hotel" || category === "activity" || category === "restaurant";
}

/** Attraction ids already booked anywhere in the trip, so a swap never duplicates one. */
export function bookedActivityIds(slots: Record<string, SlotState>): string[] {
  return Object.values(slots)
    .filter((s) => s.category === "activity" && s.status === "success" && s.payload?.id)
    .map((s) => s.payload!.id as string);
}
