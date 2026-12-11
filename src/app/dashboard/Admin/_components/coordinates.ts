/** Range check for optional coordinates; returns an error message or "". */
export function coordinateError(lat: string, long: string): string {
  if (lat === "" && long === "") return "";
  if (lat === "" || long === "") return "Enter both latitude and longitude, or neither.";
  if (!(Math.abs(Number(lat)) <= 90)) return "Latitude must be between -90 and 90.";
  if (!(Math.abs(Number(long)) <= 180)) return "Longitude must be between -180 and 180.";
  return "";
}

export const toCoord = (v: string): number | null => (v === "" ? null : Number(v));
