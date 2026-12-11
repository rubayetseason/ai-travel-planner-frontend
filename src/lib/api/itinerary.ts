import { apiFetch } from "./client";
import type {
  SearchBudget,
  SearchReason,
  SlotPayload,
  WeatherReport,
} from "@/app/system/SearchResult/_types/itinerary";

export type ReplaceSlotRequest = {
  destinationCityId: string;
  category: "hotel" | "activity" | "restaurant";
  currentId?: string;
  excludeIds: string[];
  request: string;
  reason: SearchReason;
  budget: SearchBudget;
  infants: number;
};

export async function replaceSlot(
  body: ReplaceSlotRequest
): Promise<{ payload: SlotPayload; why: string | null }> {
  return apiFetch("/api/itinerary/replace", { method: "POST", body, auth: false });
}

export async function getWeather(
  cityId: string,
  startDate: string,
  days: number
): Promise<WeatherReport> {
  return apiFetch<WeatherReport>("/api/weather", {
    auth: false,
    query: { cityId, startDate, days },
  });
}
