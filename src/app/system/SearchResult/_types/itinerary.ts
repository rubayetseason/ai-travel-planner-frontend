// Discriminated union mirroring the backend's SSE envelope exactly
// (`itinerary.controller.js`). `category` intentionally has no "meal" value
// — breakfast/lunch/dinner slots stream as category "restaurant".

export type SlotCategory = "travel" | "hotel" | "activity" | "restaurant" | "rest";

export interface SlotMeta {
  slotId: string;
  category: SlotCategory;
}

export interface TravelLeg {
  mode?: string;
  timeInMinutes?: number;
}

// Payload shape is intentionally loose/defensive: exact per-category field
// presence is a minor cross-repo risk surface, so every field is optional
// and callers render with fallbacks (e.g. `payload?.name ?? "—"`).
export interface SlotPayload {
  id?: string;
  name?: string;
  description?: string | null;
  imageUrl?: string | null;
  lat?: number | null;
  long?: number | null;
  /** hotel: price per night */
  price?: number;
  /** hotel category / restaurant price tier */
  tier?: string;
  rating?: number;
  attractionCategory?: string;
  openingHours?: string;
  entryFee?: number;
  duration?: string;
  mode?: string;
  label?: string;
  [key: string]: unknown;
}

export interface PlanEvent {
  type: "plan";
  travelLeg?: TravelLeg;
  slots: SlotMeta[];
}

export interface StateEvent {
  type: "state";
  slotId: string;
  category: SlotCategory;
  status: "pending" | "failed" | "success";
  reason?: string;
  payload?: SlotPayload;
}

export interface NarrationEvent {
  type: "narration";
  text: string;
}

export interface CompleteEvent {
  type: "complete";
}

export interface AbortedEvent {
  type: "aborted";
  reason?: string;
}

export type ItineraryEvent =
  | PlanEvent
  | StateEvent
  | NarrationEvent
  | CompleteEvent
  | AbortedEvent;

// ---- Client-side board state, derived from the events above ----

export type SlotBoardStatus = "idle" | "pending" | "failed" | "success";

export interface SlotState {
  slotId: string;
  category: SlotCategory;
  status: SlotBoardStatus;
  reason?: string;
  payload?: SlotPayload;
}

export type StreamStatus = "connecting" | "streaming" | "complete" | "aborted" | "error";

// The 4 reason / 3 budget option literals are fixed by the backend's
// deterministic intent-mapping table — note the literal space in "city life".
export type SearchReason = "nature" | "history" | "city life" | "romantic";
export type SearchBudget = "budget" | "premium" | "luxury";

export interface ItineraryRequestPayload {
  startCityId: string;
  destinationCityId: string;
  days: number;
  reason: SearchReason;
  budget: SearchBudget;
  adults: number;
  infants: number;
  /** YYYY-MM-DD, first day of the trip */
  startDate: string;
}

// Carried forward via router navigation state so the results page never
// needs the backend to echo trip metadata back in the `plan` event.
export interface SearchResultLocationState {
  payload: ItineraryRequestPayload;
  startCityName: string;
  destinationCityName: string;
  destinationImageUrl?: string | null;
  destinationDescription?: string;
}

// ---- Live weather (GET /api/weather) ----

export type WeatherIconKey =
  | "clear"
  | "partly"
  | "cloudy"
  | "fog"
  | "drizzle"
  | "rain"
  | "heavy-rain"
  | "snow"
  | "storm";

export type WeatherTipIcon =
  | "umbrella"
  | "alert"
  | "thermometer"
  | "shirt"
  | "sun"
  | "wind"
  | "droplets"
  | "backpack"
  | "camera";

export interface CurrentWeather {
  observedAt: string;
  tempC: number;
  feelsLikeC: number;
  humidity: number;
  windSpeedKmh: number;
  precipitationMm: number;
  isDay: boolean;
  condition: string;
  icon: WeatherIconKey;
}

export interface ForecastDay {
  date: string;
  tripDay: number;
  tempMinC: number;
  tempMaxC: number;
  precipitationChance: number | null;
  precipitationMm: number | null;
  windSpeedKmh: number;
  uvIndex: number | null;
  sunrise: string;
  sunset: string;
  condition: string;
  icon: WeatherIconKey;
}

export interface WeatherReport {
  city: { id: string; name: string };
  timezone: string;
  startDate: string;
  current: CurrentWeather;
  forecast: ForecastDay[];
  missingDays: number;
  tips: { icon: WeatherTipIcon; text: string }[];
}
