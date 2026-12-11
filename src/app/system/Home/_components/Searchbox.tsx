import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { Sparkles } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { routesList } from "@/constants/routeList";
import { listCities } from "@/lib/api/cities";
import type { City } from "@/app/dashboard/Admin/_types/entities";
import type { SearchResultLocationState } from "../../SearchResult/_types/itinerary";

// Reason/budget literals are fixed by the backend's deterministic
// intent-mapping table — note the literal space in "city life".
const reasonOptions: { label: string; value: "nature" | "history" | "city life" | "romantic" }[] = [
  { label: "Nature", value: "nature" },
  { label: "History", value: "history" },
  { label: "City Life", value: "city life" },
  { label: "Romantic", value: "romantic" },
];

const budgetOptions: { label: string; value: "budget" | "premium" | "luxury" }[] = [
  { label: "Budget", value: "budget" },
  { label: "Premium", value: "premium" },
  { label: "Luxury", value: "luxury" },
];

const formSchema = z
  .object({
    startCityId: z.string().min(1, "Start city is required"),
    destinationCityId: z.string().min(1, "Destination is required"),
    days: z
      .number()
      .int("Days must be a whole number")
      .min(1, "At least 1 day is required")
      .max(30, "Maximum 30 days are allowed"),
    reason: z.enum(["nature", "history", "city life", "romantic"]),
    budget: z.enum(["budget", "premium", "luxury"]),
    adults: z
      .number()
      .int("Adults must be a whole number")
      .min(1, "At least 1 adult is required"),
    infants: z
      .number()
      .int("Infants must be a whole number")
      .min(0, "Infants cannot be negative"),
    startDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a start date")
      .refine((d) => d >= format(new Date(), "yyyy-MM-dd"), "Start date can't be in the past"),
  })
  .refine((data) => data.startCityId !== data.destinationCityId, {
    message: "Destination must be different from origin",
    path: ["destinationCityId"],
  });

export type SearchFormValues = z.infer<typeof formSchema>;

const Searchbox = () => {
  const navigate = useNavigate();
  const [cities, setCities] = useState<City[]>([]);

  useEffect(() => {
    let cancelled = false;

    listCities()
      .then((data) => {
        if (!cancelled) setCities(data);
      })
      .catch(() => {
        if (!cancelled) toast.error("Failed to load cities.");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const cityMap = useMemo(() => new Map(cities.map((city) => [city.id, city])), [cities]);

  const form = useForm<SearchFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      startCityId: "",
      destinationCityId: "",
      days: 3,
      reason: undefined,
      budget: undefined,
      adults: 1,
      infants: 0,
      startDate: format(new Date(), "yyyy-MM-dd"),
    },
  });

  function onSubmit(values: SearchFormValues) {
    const startCity = cityMap.get(values.startCityId);
    const destination = cityMap.get(values.destinationCityId);

    // Submit navigates immediately with no pre-fetch — the SSE connection
    // opens on the results page itself so the user watches the agent run
    // live instead of waiting behind a spinner here.
    const state: SearchResultLocationState = {
      payload: values,
      startCityName: startCity?.name ?? "",
      destinationCityName: destination?.name ?? "",
      destinationImageUrl: destination?.imageUrl ?? null,
      destinationDescription: destination?.descp,
    };

    navigate(routesList.searchResult, { state });
  }

  return (
    <div className="z-10 w-full max-w-7xl font-raleway">
      <h1 className="mb-6 text-center text-2xl font-bold text-white drop-shadow-lg sm:mb-8 sm:text-4xl lg:text-5xl">
        How may I help you today?
      </h1>

      <div className="w-full rounded-2xl border border-white/60 bg-white/80 shadow-2xl shadow-black/20 backdrop-blur-xl sm:rounded-3xl">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="p-4 sm:p-6 lg:p-8">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <FormField
                control={form.control}
                name="startCityId"
                render={({ field }) => (
                  <FormItem className="w-full">
                    <label className="m-0 p-0 text-base font-semibold text-slate-800">
                      From
                    </label>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="h-14! w-full rounded-xl border-slate-200 bg-white text-base! text-slate-900 shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-teal-400/50">
                          <SelectValue placeholder="Start from" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {cities.map((city) => (
                          <SelectItem key={`from-${city.id}`} value={city.id}>
                            {city.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage className="font-semibold text-rose-600" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="destinationCityId"
                render={({ field }) => (
                  <FormItem className="w-full">
                    <label className="m-0 p-0 text-base font-semibold text-slate-800">
                      To
                    </label>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="h-14! w-full rounded-xl border-slate-200 bg-white text-base! text-slate-900 shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-teal-400/50">
                          <SelectValue placeholder="Going to" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {cities.map((city) => (
                          <SelectItem key={`to-${city.id}`} value={city.id}>
                            {city.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage className="font-semibold text-rose-600" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="days"
                render={({ field }) => (
                  <FormItem className="w-full">
                    <label className="m-0 p-0 text-base font-semibold text-slate-800">
                      Days
                    </label>
                    <FormControl>
                      <Input
                        type="number"
                        min={1}
                        max={30}
                        className="h-14! w-full rounded-xl border-slate-200 bg-white text-base! text-slate-900 shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-teal-400/50"
                        value={field.value}
                        onChange={(event) => field.onChange(Number(event.target.value))}
                      />
                    </FormControl>
                    <FormMessage className="font-semibold text-rose-600" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="startDate"
                render={({ field }) => (
                  <FormItem className="w-full">
                    <label className="m-0 p-0 text-base font-semibold text-slate-800">
                      Start date
                    </label>
                    <FormControl>
                      <Input
                        type="date"
                        min={format(new Date(), "yyyy-MM-dd")}
                        className="h-14! w-full rounded-xl border-slate-200 bg-white text-base! text-slate-900 shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-teal-400/50"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className="font-semibold text-rose-600" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="reason"
                render={({ field }) => (
                  <FormItem className="w-full">
                    <label className="m-0 p-0 text-base font-semibold text-slate-800">
                      Reason
                    </label>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="h-14! w-full rounded-xl border-slate-200 bg-white text-base! text-slate-900 shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-teal-400/50">
                          <SelectValue placeholder="Traveling for" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {reasonOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage className="font-semibold text-rose-600" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="budget"
                render={({ field }) => (
                  <FormItem className="w-full">
                    <label className="m-0 p-0 text-base font-semibold text-slate-800">
                      Budget
                    </label>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="h-14! w-full rounded-xl border-slate-200 bg-white text-base! text-slate-900 shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-teal-400/50">
                          <SelectValue placeholder="Select budget" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {budgetOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage className="font-semibold text-rose-600" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="adults"
                render={({ field }) => (
                  <FormItem className="w-full">
                    <p className="text-base font-semibold text-slate-800">Adults</p>
                    <div className="flex h-14 items-center overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => field.onChange(Math.max(1, field.value - 1))}
                        className="h-full rounded-none px-5 text-xl text-slate-700 hover:bg-teal-50"
                      >
                        -
                      </Button>

                      <Input
                        readOnly
                        type="number"
                        className="h-full rounded-none border-y-0 border-x text-center text-lg! font-semibold shadow-none focus-visible:ring-0"
                        value={field.value}
                      />

                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => field.onChange(field.value + 1)}
                        className="h-full rounded-none px-5 text-xl text-slate-700 hover:bg-teal-50"
                      >
                        +
                      </Button>
                    </div>
                    <FormMessage className="font-semibold text-rose-600" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="infants"
                render={({ field }) => (
                  <FormItem className="w-full">
                    <p className="text-base font-semibold text-slate-800">Infants</p>
                    <div className="flex h-14 items-center overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => field.onChange(Math.max(0, field.value - 1))}
                        className="h-full rounded-none px-5 text-xl text-slate-700 hover:bg-teal-50"
                      >
                        -
                      </Button>

                      <Input
                        readOnly
                        type="number"
                        className="h-full rounded-none border-y-0 border-x text-center text-lg! font-semibold shadow-none focus-visible:ring-0"
                        value={field.value}
                      />

                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => field.onChange(field.value + 1)}
                        className="h-full rounded-none px-5 text-xl text-slate-700 hover:bg-teal-50"
                      >
                        +
                      </Button>
                    </div>
                    <FormMessage className="font-semibold text-rose-600" />
                  </FormItem>
                )}
              />
            </div>

            <div className="pt-6 text-center">
              <Button
                type="submit"
                className="h-14 w-full rounded-full bg-gradient-animate px-10 text-lg font-semibold sm:w-auto"
                size="lg"
              >
                <Sparkles className="mr-2" />
                Generate Plan
              </Button>
            </div>
          </form>
        </Form>
      </div>
    </div>
  );
};

export default Searchbox;
