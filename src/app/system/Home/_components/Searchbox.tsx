import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { addDays, differenceInCalendarDays, format, parseISO } from "date-fns";
import type { DateRange } from "react-day-picker";
import { CalendarDays, Minus, Plus, Sparkles } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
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
      startDate: "",
    },
  });

  useEffect(() => {
    const dhaka = cities.find((c) => c.name === "Dhaka");
    const cox = cities.find((c) => c.name === "Cox's Bazar");
    if (!form.getValues("startCityId") && dhaka) form.setValue("startCityId", dhaka.id);
    if (!form.getValues("destinationCityId") && cox) form.setValue("destinationCityId", cox.id);
  }, [cities, form]);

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

  const [range, setRange] = useState<DateRange | undefined>();
  const [open, setOpen] = useState(false);
  const today = new Date(new Date().setHours(0, 0, 0, 0));

  function pickRange(r: DateRange | undefined) {
    setRange(r);
    if (!r?.from) return;
    const to = r.to ?? r.from;
    form.setValue("startDate", format(r.from, "yyyy-MM-dd"), { shouldValidate: true });
    form.setValue("days", differenceInCalendarDays(to, r.from) + 1, { shouldValidate: true });
    if (r.to && r.to > r.from) setOpen(false);
  }

  const startDate = form.watch("startDate");
  const days = form.watch("days");
  const rangeLabel = range?.from
    ? `${format(parseISO(startDate), "dd MMM")} - ${format(addDays(parseISO(startDate), days - 1), "dd MMM yyyy")} (${days} day${days > 1 ? "s" : ""})`
    : "Select dates";

  const lbl = "text-[11px] font-semibold uppercase tracking-wide text-white drop-shadow";
  const ctl = "h-11! w-full rounded-lg border-white/50 bg-white/85 text-base! text-slate-900 shadow-none outline-none focus-visible:ring-2 focus-visible:ring-orange-400/60";
  const err = "text-xs font-semibold text-rose-200";

  const citySelect = (name: "startCityId" | "destinationCityId", label: string, ph: string) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem className="gap-1">
          <label className={lbl}>{label}</label>
          <Select onValueChange={field.onChange} value={field.value}>
            <FormControl>
              <SelectTrigger className={ctl}>
                <SelectValue placeholder={ph} />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              {cities.map((city) => (
                <SelectItem key={`${name}-${city.id}`} value={city.id}>
                  {city.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FormMessage className={err} />
        </FormItem>
      )}
    />
  );

  const enumSelect = (
    name: "reason" | "budget",
    label: string,
    ph: string,
    options: { label: string; value: string }[],
  ) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem className="gap-1">
          <label className={lbl}>{label}</label>
          <Select onValueChange={field.onChange} value={field.value}>
            <FormControl>
              <SelectTrigger className={ctl}>
                <SelectValue placeholder={ph} />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              {options.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FormMessage className={err} />
        </FormItem>
      )}
    />
  );

  const stepper = (name: "adults" | "infants", label: string, min: number) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem className="gap-1">
          <label className={lbl}>{label}</label>
          <div className="flex h-11 items-center justify-between rounded-lg border border-white/50 bg-white/85 px-1">
            <Button type="button" variant="ghost" size="icon" className="size-8 text-slate-700"
              onClick={() => field.onChange(Math.max(min, field.value - 1))}>
              <Minus className="size-4" />
            </Button>
            <span className="text-xl font-bold text-slate-900">{field.value}</span>
            <Button type="button" variant="ghost" size="icon" className="size-8 text-slate-700"
              onClick={() => field.onChange(field.value + 1)}>
              <Plus className="size-4" />
            </Button>
          </div>
          <FormMessage className={err} />
        </FormItem>
      )}
    />
  );

  return (
    <div className="w-full max-w-5xl font-raleway">
      <div className="rounded-2xl border border-white/40 bg-white/20 p-4 shadow-2xl shadow-black/30 backdrop-blur-xl sm:p-5">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-[1fr_1fr_1.4fr]">
              {citySelect("startCityId", "From", "Start from")}
              {citySelect("destinationCityId", "To", "Going to")}
              <div className="col-span-2 space-y-1 lg:col-span-1">
                <label className={lbl}>Dates</label>
                <Popover open={open} onOpenChange={setOpen}>
                  <PopoverTrigger asChild>
                    <button type="button" className={`${ctl} flex items-center gap-2 border px-3 text-left`}>
                      <CalendarDays className="size-4 shrink-0 text-slate-600" />
                      <span className="truncate">{rangeLabel}</span>
                    </button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="range"
                      numberOfMonths={2}
                      selected={range}
                      onSelect={pickRange}
                      disabled={[{ before: today }, ...(range?.from && !range.to ? [{ after: addDays(range.from, 29) }] : [])]}
                    />
                  </PopoverContent>
                </Popover>
                {(form.formState.errors.startDate || form.formState.errors.days) && (
                  <p className={err}>{form.formState.errors.startDate?.message ?? form.formState.errors.days?.message}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-[1fr_1fr_1fr_1fr_auto] lg:items-end">
              {enumSelect("reason", "Reason", "Traveling for", reasonOptions)}
              {enumSelect("budget", "Budget", "Select budget", budgetOptions)}
              {stepper("adults", "Adults", 1)}
              {stepper("infants", "Infants", 0)}
              <Button
                type="submit"
                className="col-span-2 h-11 rounded-lg bg-gradient-animate px-8 text-base font-semibold lg:col-span-1"
              >
                <Sparkles className="mr-2 size-4" />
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
