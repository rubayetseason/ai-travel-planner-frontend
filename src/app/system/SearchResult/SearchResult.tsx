import { useEffect } from "react";
import { motion } from "motion/react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import AiLoader from "@/components/loaders/AiLoader";
import { AuroraBackground } from "@/components/ui/aurora-background";
import { routesList } from "@/constants/routeList";
import { useItineraryStream } from "@/lib/sse/itinerarySSE";

import EditResult from "./_components/EditResult";
import ItineraryBoard from "./_components/ItineraryBoard";
import type { SearchResultLocationState } from "./_types/itinerary";

type ItineraryRunProps = {
  locationState: SearchResultLocationState;
  onRetry: () => void;
};

// Split out so it can be keyed on `location.key` by the parent below — a
// fresh key forces a full remount (and therefore a clean useItineraryStream
// run) on every navigation to this route, including a retry/"Plan Again"
// that re-submits an identical payload.
const ItineraryRun = ({ locationState, onRetry }: ItineraryRunProps) => {
  const { payload, startCityName, destinationCityName } = locationState;
  const stream = useItineraryStream(payload);

  return (
    <div className="min-h-screen overflow-x-hidden bg-black text-white">
      {stream.status === "connecting" && <AiLoader />}

      <AuroraBackground className="h-[42vh] min-h-[260px] sm:h-[46vh]">
        <motion.div
          initial={{ opacity: 0.0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{
            delay: 0.2,
            duration: 0.6,
            ease: "easeInOut",
          }}
          className="relative mx-auto flex w-full max-w-5xl flex-col items-center justify-center gap-4 px-4 text-center"
        >
          <div className="text-3xl font-bold text-white font-raleway sm:text-4xl lg:text-5xl">
            {startCityName} to {destinationCityName}
          </div>
          <p className="max-w-2xl text-sm text-white/80 sm:text-base">
            Watch your AI travel agent build the itinerary live, day by day.
          </p>
        </motion.div>
      </AuroraBackground>

      {stream.status !== "connecting" && (
        <ItineraryBoard
          stream={stream}
          startCityName={startCityName}
          destinationCityName={destinationCityName}
          onRetry={onRetry}
        />
      )}

      <div className="mx-auto flex w-full max-w-7xl flex-col items-stretch justify-end gap-3 px-4 pb-14 font-raleway sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <EditResult locationState={locationState} />
        <Button
          size="lg"
          variant="outline"
          className="w-full cursor-pointer sm:w-auto"
          asChild
        >
          <Link to={routesList.system}>Start a New Search</Link>
        </Button>
      </div>
    </div>
  );
};

const SearchResult = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const state = (location.state as SearchResultLocationState | null) ?? null;

  // A hard refresh (or arriving here directly) loses `location.state` —
  // bounce back to the search form instead of rendering a broken page.
  useEffect(() => {
    if (!state?.payload) {
      toast.error("Start a new search to see results.");
      navigate(routesList.system, { replace: true });
    }
  }, [state, navigate]);

  if (!state?.payload) {
    return null;
  }

  const handleRetry = () => {
    navigate(routesList.searchResult, { state, replace: true });
  };

  return <ItineraryRun key={location.key} locationState={state} onRetry={handleRetry} />;
};

export default SearchResult;
