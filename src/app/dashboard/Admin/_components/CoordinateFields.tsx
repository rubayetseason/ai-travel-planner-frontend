import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { embedUrl, googleMapsUrl } from "@/lib/places";

type CoordinateFieldsProps = {
  idPrefix: string;
  lat: string;
  long: string;
  onChange: (next: { lat?: string; long?: string }) => void;
  /** Used only for the preview's map link. */
  name?: string;
};

/** Optional lat/long inputs + a live keyless map preview once both are valid. */
const CoordinateFields = ({ idPrefix, lat, long, onChange, name = "" }: CoordinateFieldsProps) => {
  const la = Number(lat);
  const lo = Number(long);
  const valid = lat !== "" && long !== "" && Math.abs(la) <= 90 && Math.abs(lo) <= 180;
  const place = { name, city: "", lat: la, long: lo };

  return (
    <div className="grid gap-3">
      <div className="grid grid-cols-2 gap-4">
        <div className="grid gap-2">
          <Label htmlFor={`${idPrefix}-lat`}>Latitude (optional)</Label>
          <Input
            id={`${idPrefix}-lat`}
            type="number"
            step="0.0000001"
            value={lat}
            onChange={(e) => onChange({ lat: e.target.value })}
            placeholder="e.g. 21.4272"
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor={`${idPrefix}-long`}>Longitude (optional)</Label>
          <Input
            id={`${idPrefix}-long`}
            type="number"
            step="0.0000001"
            value={long}
            onChange={(e) => onChange({ long: e.target.value })}
            placeholder="e.g. 92.0058"
          />
        </div>
      </div>
      {valid && (
        <div className="overflow-hidden rounded-xl border">
          <iframe title="Location preview" src={embedUrl(place, "satellite")} className="h-44 w-full" loading="lazy" />
          <a
            href={googleMapsUrl(place)}
            target="_blank"
            rel="noreferrer"
            className="block bg-slate-50 px-3 py-1.5 text-xs font-medium text-teal-700 hover:underline"
          >
            Open in Google Maps
          </a>
        </div>
      )}
    </div>
  );
};

export default CoordinateFields;
