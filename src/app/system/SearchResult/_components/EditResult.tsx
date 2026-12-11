import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { PencilLine } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ShineBorder } from "@/components/ui/shine-border";
import { Textarea } from "@/components/ui/textarea";
import { routesList } from "@/constants/routeList";
import type { SearchResultLocationState } from "../_types/itinerary";

type EditResultProps = {
  locationState: SearchResultLocationState;
};

const EditResult = ({ locationState }: EditResultProps) => {
  const [message, setMessage] = useState("");
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const handlePlanAgain = () => {
    // The feedback textarea is UX-only for now — there is no `feedback`
    // field in the SSE request contract, so it isn't sent to the backend.
    // "Plan Again" simply re-navigates with the original payload, which
    // remounts the results page and starts a fresh SSE run.
    setOpen(false);
    // SearchResult keys its itinerary-run subtree on `location.key`, so a
    // plain re-navigation here (even with an identical payload) is enough
    // to force a clean remount and a fresh SSE run.
    navigate(routesList.searchResult, { state: locationState, replace: true });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="lg" variant="outline" className="w-full rounded-full font-raleway">
          <PencilLine /> Re-plan this trip
        </Button>
      </DialogTrigger>

      <DialogContent className="font-raleway sm:max-w-lg rounded-2xl animate-in fade-in-0 zoom-in-95 duration-300">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">
            Request a Plan Change
          </DialogTitle>
        </DialogHeader>

        <ShineBorder shineColor={["#2dd4bf", "#38bdf8", "#818cf8"]} />
        {/* Textarea */}
        <div className="mt-4">
          <Textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Tell us what you'd like to change in your trip plan..."
            className="
              min-h-[140px]
              text-base
              focus-visible:ring-1
              focus-visible:ring-teal-500
            "
          />
        </div>

        {/* Actions */}
        <div className="mt-6 flex justify-end gap-3">
          <DialogTrigger asChild>
            <Button variant="ghost">Cancel</Button>
          </DialogTrigger>

          <Button className="bg-gradient-animate" onClick={handlePlanAgain}>
            Plan Again
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
export default EditResult;
