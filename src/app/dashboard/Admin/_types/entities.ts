export interface City {
  id: string;
  name: string;
  descp: string;
  lat: number | null;
  long: number | null;
  imageUrl: string | null;
}

export type TravelMode = "Car" | "Bus" | "Bike" | "Walk" | "Boat";

export interface TravelConnector {
  id: string;
  city1Id: string;
  city1: string;
  city2Id: string;
  city2: string;
  mode: TravelMode;
  timeInMinutes: number;
}

export type HotelCategory = "Budget" | "Standard" | "Premium" | "Luxury";

// The 11 sealed visit tags (CONTEXT.md / issue 02) shared by hotels,
// attractions, and restaurants for suggestedFor/notSuggestedFor arrays.
export type Tag =
  | "romantic"
  | "family"
  | "adventure"
  | "nature"
  | "beach"
  | "urban"
  | "view"
  | "historic"
  | "culture"
  | "luxury"
  | "rooftop";

export interface HotelItem {
  id: string;
  cityId: string;
  city: string;
  name: string;
  category: HotelCategory;
  price: number;
  description: string | null;
  lat: number | null;
  long: number | null;
  imageUrl: string | null;
  suggestedFor: Tag[];
  notSuggestedFor: Tag[];
}

export type AttractionCategory =
  | "Nature"
  | "Beach"
  | "Historic"
  | "Adventure"
  | "Culture";

export interface Attraction {
  id: string;
  cityId: string;
  city: string;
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
}

export interface AttractionConnector {
  id: string;
  hotelId: string;
  hotel: string;
  attractionId: string;
  attraction: string;
  mode: TravelMode;
  time: number;
}

// Matches the backend `restaurants` schema exactly — no `cuisine` field.
// `priceTier` reuses the hotel category enum (Budget/Standard/Premium/Luxury).
export interface Restaurant {
  id: string;
  cityId: string;
  city: string;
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
}
