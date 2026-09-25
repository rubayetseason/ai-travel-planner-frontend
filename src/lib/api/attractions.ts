import { apiFetch, type PaginatedResponse } from "./client";
import type { Attraction, AttractionCategory, Tag } from "@/app/dashboard/Admin/_types/entities";

const BASE = "/api/attractions";

export type AttractionPayload = {
  cityId: string;
  name: string;
  descp: string;
  lat: number;
  long: number;
  category: AttractionCategory;
  rating: number;
  openingHours: string;
  entryFee: number;
  duration: string;
  imageUrl: string;
  suggestedFor: Tag[];
  notSuggestedFor: Tag[];
};

export async function listAttractions(): Promise<Attraction[]> {
  const response = await apiFetch<PaginatedResponse<Attraction>>(BASE, {
    query: { limit: 100 },
  });
  return response.data;
}

export async function createAttraction(payload: AttractionPayload): Promise<Attraction> {
  return apiFetch<Attraction>(BASE, { method: "POST", body: payload });
}

export async function updateAttraction(
  id: string,
  payload: AttractionPayload
): Promise<Attraction> {
  return apiFetch<Attraction>(`${BASE}/${id}`, { method: "PUT", body: payload });
}

export async function deleteAttraction(id: string): Promise<void> {
  await apiFetch<void>(`${BASE}/${id}`, { method: "DELETE" });
}
