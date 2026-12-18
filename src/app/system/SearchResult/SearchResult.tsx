import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { format } from "date-fns";
import { Baby, CalendarDays, Compass, Download, Home, Users, Wallet } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";

import { AiDventureAssets } from "@/assets";
import { Button } from "@/components/ui/button";
import AiLoader from "@/components/loaders/AiLoader";
import { routesList } from "@/constants/routeList";
import { ApiError } from "@/lib/api/client";
import { getWeather } from "@/lib/api/itinerary";
import { useItineraryStream } from "@/lib/sse/itinerarySSE";

import EditResult from "./_components/EditResult";
import ItineraryBoard from "./_components/ItineraryBoard";
import PrintItinerary from "./_components/PrintItinerary";
import WeatherPanel from "./_components/WeatherPanel";
import { tripDate } from "./_lib/slots";
import type { SearchResultLocationState, WeatherReport } from "./_types/itinerary";

function useWeather(cityId: string, startDate: string, days: number) {
  const [weather, setWeather] = useState<WeatherReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getWeather(cityId, startDate, days)
      .then((data) => !cancelled && setWeather(data))
      .catch((err) => !cancelled && setError(err instanceof ApiError ? err.message : "Weather is unavailable right now."))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [cityId, startDate, days]);

  return { weather, error, loading };
}

type ItineraryRunProps = {
  locationState: SearchResultLocationState;
  onRetry: () => void;
};

// Keyed on `location.key` by the parent: a fresh key remounts this subtree,
// giving "Plan Again" / "Try Again" a clean SSE run even with an identical payload.
const ItineraryRun = ({ locationState, onRetry }: ItineraryRunProps) => {
  const { payload, startCityName, destinationCityName, destinationImageUrl, destinationDescription } = locationState;
  const stream = useItineraryStream(payload);
  const { weather, error: weatherError, loading: weatherLoading } = useWeather(
    payload.destinationCityId,
    payload.startDate,
    payload.days
  );

  const handleDownload = () => {
    // The browser's print dialog -> "Save as PDF". The title becomes the default file name.
    const previous = document.title;
    document.title = `Ai-Dventure – ${startCityName} to ${destinationCityName}`;
    window.print();
    document.title = previous;
  };

  const start = tripDate(payload.startDate, 1);
  const end = tripDate(payload.startDate, payload.days);
  const chips = [
    { icon: CalendarDays, text: `${format(start, "d MMM")} – ${format(end, "d MMM yyyy")}` },
    { icon: Users, text: `${payload.adults} adult${payload.adults > 1 ? "s" : ""}` },
    ...(payload.infants ? [{ icon: Baby, text: `${payload.infants} infant${payload.infants > 1 ? "s" : ""}` }] : []),
    { icon: Compass, text: payload.reason },
    { icon: Wallet, text: `${payload.budget} budget` },
  ];

  return (
    <div className="min-h-screen overflow-x-clip bg-[#f6f4ef] font-raleway text-slate-800">
      <div className="print:hidden">
        {stream.status === "connecting" && <AiLoader />}

        {/* Hero */}
        <header className="relative h-[46vh] min-h-[340px] overflow-hidden">
          {destinationImageUrl ? (
            <img src={destinationImageUrl} alt={destinationCityName} className="absolute inset-0 size-full object-cover" />
          ) : (
            <div className="absolute inset-0 bg-linear-to-br from-teal-300 via-sky-400 to-indigo-400" />
          )}
          <div className="absolute inset-0 bg-linear-to-b from-black/35 via-black/10 to-[#f6f4ef]" />

          <nav className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
            <Link to={routesList.system} className="flex items-center gap-2 text-white">
              <img src={AiDventureAssets.logos.whiteLogo} alt="" className="h-8" />
              <span className="text-lg font-bold drop-shadow">Ai-Dventure</span>
            </Link>
            <Button asChild size="sm" variant="secondary" className="rounded-full bg-white/85 backdrop-blur">
              <Link to={routesList.system}>
                <Home /> New search
              </Link>
            </Button>
          </nav>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.6, ease: "easeOut" }}
            className="relative z-10 mx-auto flex h-[calc(100%-72px)] max-w-7xl flex-col justify-center px-4 sm:px-6 lg:px-8"
          >
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-white/90 drop-shadow">
              {startCityName} → {destinationCityName}
            </p>
            <h1 className="font-comforter text-6xl leading-tight text-white drop-shadow-lg sm:text-7xl lg:text-8xl">
              {destinationCityName}
            </h1>
            <div className="mt-3 flex flex-wrap gap-2">
              {chips.map(({ icon: Icon, text }) => (
                <span
                  key={text}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3.5 py-1.5 text-sm font-semibold capitalize text-slate-700 shadow-sm backdrop-blur"
                >
                  <Icon className="size-4 text-teal-600" /> {text}
                </span>
              ))}
            </div>
          </motion.div>
        </header>

        {/* Body */}
        <main className="relative z-10 mx-auto -mt-6 grid max-w-7xl gap-6 px-4 pb-16 sm:px-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:px-8">
          <div className="min-w-0">
            {stream.status !== "connecting" && (
              <ItineraryBoard stream={stream} trip={locationState} weather={weather} onRetry={onRetry} />
            )}
          </div>

          <aside className="space-y-4 lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:self-start lg:overflow-y-auto">
            <WeatherPanel weather={weather} loading={weatherLoading} error={weatherError} />

            <div className="space-y-2 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-black/5">
              <Button
                size="lg"
                className="w-full rounded-full bg-gradient-animate"
                onClick={handleDownload}
                disabled={stream.status !== "complete"}
              >
                <Download /> Download PDF
              </Button>
              {stream.status !== "complete" && (
                <p className="text-center text-xs text-slate-400">Available once your itinerary is ready</p>
              )}
              <EditResult locationState={locationState} />
            </div>

            {destinationDescription && (
              <p className="rounded-3xl bg-white/60 p-5 text-sm leading-relaxed text-slate-600 ring-1 ring-black/5">
                <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-400">
                  About {destinationCityName}
                </span>
                {destinationDescription}
              </p>
            )}
          </aside>
        </main>
      </div>

      <PrintItinerary stream={stream} trip={locationState} weather={weather} />
    </div>
  );
};

const SearchResult = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const raw = (location.state as SearchResultLocationState | null) ?? null;
  // History entries from older builds lack startDate; treat them as missing.
  const state = raw?.payload?.startDate ? raw : null;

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
