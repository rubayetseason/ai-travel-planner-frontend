import type {
  AttractionCategory,
  HotelCategory,
  Tag,
  TravelMode,
} from "../_types/entities";

// Option vocabularies backing Select / SearchableSelect / TagPicker controls
// across the admin CRUD forms. Entity data itself now comes from the live
// backend via `src/lib/api/*` + `useCrudResource` — no more mock rows here.

export const travelModes: TravelMode[] = ["Car", "Bus", "Bike", "Walk", "Boat"];

export const hotelCategories: HotelCategory[] = [
  "Budget",
  "Standard",
  "Premium",
  "Luxury",
];

export const attractionCategories: AttractionCategory[] = [
  "Nature",
  "Beach",
  "Historic",
  "Adventure",
  "Culture",
];

// The 11 sealed visit tags (CONTEXT.md / issue 02) — single source of truth
// for TagPicker's pill grid.
export const visitTags: Tag[] = [
  "romantic",
  "family",
  "adventure",
  "nature",
  "beach",
  "urban",
  "view",
  "historic",
  "culture",
  "luxury",
  "rooftop",
];
