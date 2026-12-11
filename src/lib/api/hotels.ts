import { apiFetch, type PaginatedResponse } from "./client";
import type { HotelCategory, HotelItem, Tag } from "@/app/dashboard/Admin/_types/entities";

const BASE = "/api/hotels";

export type HotelPayload = {
  cityId: string;
  name: string;
  category: HotelCategory;
  price: number;
  description: string | null;
  lat: number | null;
  long: number | null;
  imageUrl: string | null;
  suggestedFor: Tag[];
  notSuggestedFor: Tag[];
};

export async function listHotels(): Promise<HotelItem[]> {
  const response = await apiFetch<PaginatedResponse<HotelItem>>(BASE, {
    query: { limit: 100 },
  });
  return response.data;
}

export async function createHotel(payload: HotelPayload): Promise<HotelItem> {
  return apiFetch<HotelItem>(BASE, { method: "POST", body: payload });
}

export async function updateHotel(id: string, payload: HotelPayload): Promise<HotelItem> {
  return apiFetch<HotelItem>(`${BASE}/${id}`, { method: "PUT", body: payload });
}

export async function deleteHotel(id: string): Promise<void> {
  await apiFetch<void>(`${BASE}/${id}`, { method: "DELETE" });
}
