import { apiFetch, type PaginatedResponse } from "./client";
import type { AttractionConnector, TravelMode } from "@/app/dashboard/Admin/_types/entities";

const BASE = "/api/attraction-connectors";

export type AttractionConnectorPayload = {
  hotelId: string;
  attractionId: string;
  mode: TravelMode;
  time: number;
};

export async function listAttractionConnectors(): Promise<AttractionConnector[]> {
  const response = await apiFetch<PaginatedResponse<AttractionConnector>>(BASE, {
    query: { limit: 100 },
  });
  return response.data;
}

export async function createAttractionConnector(
  payload: AttractionConnectorPayload
): Promise<AttractionConnector> {
  return apiFetch<AttractionConnector>(BASE, { method: "POST", body: payload });
}

export async function updateAttractionConnector(
  id: string,
  payload: AttractionConnectorPayload
): Promise<AttractionConnector> {
  return apiFetch<AttractionConnector>(`${BASE}/${id}`, { method: "PUT", body: payload });
}

export async function deleteAttractionConnector(id: string): Promise<void> {
  await apiFetch<void>(`${BASE}/${id}`, { method: "DELETE" });
}
