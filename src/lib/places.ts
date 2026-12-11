// Free, keyless Google Maps links and embeds. The `maps.google.com/maps
// ?...output=embed` form redirects to Google's frameable /maps/embed page,
// so no Maps Platform API key or billing is involved.

export type PlaceRef = {
  name: string;
  city: string;
  lat?: number | null;
  long?: number | null;
};

function hasCoords(place: PlaceRef): place is PlaceRef & { lat: number; long: number } {
  return typeof place.lat === "number" && typeof place.long === "number";
}

/** "lat,long" when known, otherwise a name search Google can geocode. */
function query(place: PlaceRef): string {
  return hasCoords(place)
    ? `${place.lat},${place.long}`
    : `${place.name}, ${place.city}, Bangladesh`;
}

export type EmbedMode = "satellite" | "map" | "street";

export function embedUrl(place: PlaceRef, mode: EmbedMode): string {
  if (mode === "street" && hasCoords(place)) {
    return `https://maps.google.com/maps?layer=c&cbll=${place.lat},${place.long}&cbp=12,0,0,0,0&output=svembed`;
  }
  const type = mode === "satellite" ? "k" : "m";
  return `https://maps.google.com/maps?q=${encodeURIComponent(query(place))}&t=${type}&z=16&output=embed`;
}

export function canStreetView(place: PlaceRef): boolean {
  return hasCoords(place);
}

export function googleMapsUrl(place: PlaceRef): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query(place))}`;
}

export function googleStreetViewUrl(place: PlaceRef): string {
  return hasCoords(place)
    ? `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${place.lat},${place.long}`
    : googleMapsUrl(place);
}

export function googleImagesUrl(place: PlaceRef): string {
  return `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(`${place.name} ${place.city}`)}`;
}
