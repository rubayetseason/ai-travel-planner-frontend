import { apiFetch, type PaginatedResponse } from "./client";
import type { HotelCategory, Restaurant, Tag } from "@/app/dashboard/Admin/_types/entities";

const BASE = "/api/restaurants";

export type RestaurantPayload = {
  cityId: string;
  name: string;
  description: string;
  priceTier: HotelCategory;
  rating: number;
  openingHours: string;
  imageUrl: string;
  lat: number | null;
  long: number | null;
  suggestedFor: Tag[];
  notSuggestedFor: Tag[];
};

export async function listRestaurants(): Promise<Restaurant[]> {
  const response = await apiFetch<PaginatedResponse<Restaurant>>(BASE, {
    query: { limit: 100 },
  });
  return response.data;
}

export async function createRestaurant(payload: RestaurantPayload): Promise<Restaurant> {
  return apiFetch<Restaurant>(BASE, { method: "POST", body: payload });
}

export async function updateRestaurant(
  id: string,
  payload: RestaurantPayload
): Promise<Restaurant> {
  return apiFetch<Restaurant>(`${BASE}/${id}`, { method: "PUT", body: payload });
}

export async function deleteRestaurant(id: string): Promise<void> {
  await apiFetch<void>(`${BASE}/${id}`, { method: "DELETE" });
}
