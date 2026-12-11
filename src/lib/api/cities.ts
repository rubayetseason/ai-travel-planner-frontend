import { apiFetch, type PaginatedResponse } from "./client";
import type { City } from "@/app/dashboard/Admin/_types/entities";

const BASE = "/api/cities";

export type CityPayload = {
  name: string;
  descp: string;
  lat: number | null;
  long: number | null;
  imageUrl: string | null;
};

export async function listCities(): Promise<City[]> {
  const response = await apiFetch<PaginatedResponse<City>>(BASE, {
    query: { limit: 100 },
  });
  return response.data;
}

export async function createCity(payload: CityPayload): Promise<City> {
  return apiFetch<City>(BASE, { method: "POST", body: payload });
}

export async function updateCity(id: string, payload: CityPayload): Promise<City> {
  return apiFetch<City>(`${BASE}/${id}`, { method: "PUT", body: payload });
}

export async function deleteCity(id: string): Promise<void> {
  await apiFetch<void>(`${BASE}/${id}`, { method: "DELETE" });
}
