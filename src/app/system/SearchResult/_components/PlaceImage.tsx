import { useState } from "react";

import { cn } from "@/lib/utils";
import { CATEGORY_INFO } from "../_lib/slots";
import type { SlotCategory } from "../_types/itinerary";

type PlaceImageProps = {
  src?: string | null;
  alt: string;
  category: SlotCategory;
  className?: string;
};

/** The place photo, or a tinted gradient with the category icon when it is missing or broken. */
const PlaceImage = ({ src, alt, category, className }: PlaceImageProps) => {
  const [failed, setFailed] = useState(false);
  const { icon: Icon, tint } = CATEGORY_INFO[category];

  if (!src || failed) {
    return (
      <div className={cn("grid place-items-center bg-linear-to-br text-white", tint, className)}>
        <Icon className="size-8 opacity-90" aria-hidden />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className={cn("object-cover", className)}
    />
  );
};

export default PlaceImage;
