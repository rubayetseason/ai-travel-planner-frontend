import { useState } from "react";
import { Camera, Clock, ExternalLink, Footprints, Map, Satellite, Star, Ticket } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  canStreetView,
  embedUrl,
  googleImagesUrl,
  googleMapsUrl,
  googleStreetViewUrl,
  type EmbedMode,
  type PlaceRef,
} from "@/lib/places";
import { cn } from "@/lib/utils";
import PlaceImage from "./PlaceImage";
import type { SlotCategory, SlotPayload } from "../_types/itinerary";

type PlacePreviewDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category: SlotCategory;
  payload: SlotPayload;
  cityName: string;
};

const MODES: { mode: EmbedMode; label: string; icon: typeof Map }[] = [
  { mode: "satellite", label: "Satellite", icon: Satellite },
  { mode: "map", label: "Map", icon: Map },
  { mode: "street", label: "Street View", icon: Footprints },
];

const PlacePreviewDialog = ({ open, onOpenChange, category, payload, cityName }: PlacePreviewDialogProps) => {
  const [mode, setMode] = useState<EmbedMode>("satellite");
  const place: PlaceRef = { name: payload.name ?? "", city: cityName, lat: payload.lat, long: payload.long };
  const streetOk = canStreetView(place);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto p-0 font-raleway sm:max-w-3xl">
        <div className="relative h-44 w-full overflow-hidden rounded-t-xl sm:h-56">
          <PlaceImage src={payload.imageUrl} alt={payload.name ?? ""} category={category} className="size-full" />
          <div className="absolute inset-0 bg-linear-to-t from-black/70 via-black/10 to-transparent" />
          <DialogHeader className="absolute inset-x-0 bottom-0 p-5 text-left">
            <DialogTitle className="text-2xl font-bold text-white drop-shadow">{payload.name}</DialogTitle>
            <DialogDescription className="text-white/85">
              {[payload.attractionCategory ?? payload.tier, cityName].filter(Boolean).join(" · ")}
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="space-y-4 px-5 pb-5">
          <div className="flex flex-wrap gap-2 text-xs font-medium text-slate-700">
            {typeof payload.rating === "number" && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-amber-700">
                <Star className="size-3.5 fill-amber-400 text-amber-400" /> {payload.rating.toFixed(1)}
              </span>
            )}
            {typeof payload.entryFee === "number" && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-emerald-700">
                <Ticket className="size-3.5" /> {payload.entryFee === 0 ? "Free entry" : `৳${payload.entryFee}`}
              </span>
            )}
            {typeof payload.price === "number" && (
              <span className="rounded-full bg-violet-50 px-3 py-1 text-violet-700">৳{payload.price} / night</span>
            )}
            {payload.openingHours && (
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-3 py-1 text-sky-700">
                <Clock className="size-3.5" /> {payload.openingHours}
              </span>
            )}
            {payload.duration && (
              <span className="rounded-full bg-slate-100 px-3 py-1">{payload.duration}</span>
            )}
          </div>

          {payload.description && <p className="text-sm leading-relaxed text-slate-600">{payload.description}</p>}

          <div className="inline-flex rounded-full bg-slate-100 p-1">
            {MODES.map(({ mode: m, label, icon: Icon }) => (
              <button
                key={m}
                type="button"
                disabled={m === "street" && !streetOk}
                onClick={() => setMode(m)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40",
                  mode === m ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"
                )}
              >
                <Icon className="size-3.5" /> {label}
              </button>
            ))}
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
            <iframe
              key={mode}
              title={`${payload.name} ${mode}`}
              src={embedUrl(place, mode)}
              className="h-[340px] w-full"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          </div>
          {mode === "street" && (
            <p className="-mt-2 text-xs text-slate-500">
              Street View coverage in Bangladesh is limited. If the panorama is blank, try Satellite or open it in Google Maps.
            </p>
          )}
          {!streetOk && (
            <p className="-mt-2 text-xs text-slate-500">Exact coordinates aren&apos;t set for this place yet, so the map shows a name search.</p>
          )}

          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm">
              <a href={googleMapsUrl(place)} target="_blank" rel="noreferrer">
                <ExternalLink /> Open in Google Maps
              </a>
            </Button>
            {streetOk && (
              <Button asChild variant="outline" size="sm">
                <a href={googleStreetViewUrl(place)} target="_blank" rel="noreferrer">
                  <Footprints /> Full Street View
                </a>
              </Button>
            )}
            <Button asChild variant="outline" size="sm">
              <a href={googleImagesUrl(place)} target="_blank" rel="noreferrer">
                <Camera /> More photos
              </a>
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PlacePreviewDialog;
