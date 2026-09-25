import { apiFetch, type PaginatedResponse } from "./client";
import type { TravelConnector, TravelMode } from "@/app/dashboard/Admin/_types/entities";

const BASE = "/api/travel-connectors";

export type TravelConnectorPayload = {
  city1Id: string;
  city2Id: string;
  mode: TravelMode;
  timeInMinutes: number;
};

export async function listTravelConnectors(): Promise<TravelConnector[]> {
  const response = await apiFetch<PaginatedResponse<TravelConnector>>(BASE, {
    query: { limit: 100 },
  });
  return response.data;
}

export async function createTravelConnector(
  payload: TravelConnectorPayload
): Promise<TravelConnector> {
  return apiFetch<TravelConnector>(BASE, { method: "POST", body: payload });
}

export async function updateTravelConnector(
  id: string,
  payload: TravelConnectorPayload
): Promise<TravelConnector> {
  return apiFetch<TravelConnector>(`${BASE}/${id}`, { method: "PUT", body: payload });
}

export async function deleteTravelConnector(id: string): Promise<void> {
  await apiFetch<void>(`${BASE}/${id}`, { method: "DELETE" });
}
