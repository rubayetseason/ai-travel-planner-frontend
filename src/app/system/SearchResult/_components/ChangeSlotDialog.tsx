import { useState } from "react";
import { Loader2, Sparkles, Wand2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const SUGGESTIONS: Record<"hotel" | "activity" | "restaurant", string[]> = {
  activity: [
    "Something indoors",
    "More adventurous",
    "Historic & cultural",
    "Great views",
    "Family-friendly",
    "Less walking",
    "Higher rated",
    "Cheaper entry",
  ],
  restaurant: [
    "Local cuisine",
    "Seafood",
    "Fine dining",
    "Budget-friendly",
    "Rooftop or a view",
    "Family-friendly",
    "Higher rated",
  ],
  hotel: [
    "Cheaper",
    "More luxurious",
    "Better view",
    "Family-friendly",
    "Romantic",
    "Closer to nature",
  ],
};

type ChangeSlotDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category: "hotel" | "activity" | "restaurant";
  currentName: string;
  onSubmit: (request: string) => Promise<void>;
};

const ChangeSlotDialog = ({ open, onOpenChange, category, currentName, onSubmit }: ChangeSlotDialogProps) => {
  const [picked, setPicked] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const request = [...picked, note.trim()].filter(Boolean).join(". ");

  const toggle = (pill: string) =>
    setPicked((cur) => (cur.includes(pill) ? cur.filter((p) => p !== pill) : [...cur, pill]));

  const submit = async () => {
    setBusy(true);
    try {
      await onSubmit(request);
      setPicked([]);
      setNote("");
      onOpenChange(false);
    } catch {
      // The caller already toasted the error; keep the dialog open to retry.
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !busy && onOpenChange(o)}>
      <DialogContent className="font-raleway sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Wand2 className="size-5 text-teal-600" /> What would you like instead?
          </DialogTitle>
          <DialogDescription>
            Replacing <span className="font-semibold text-slate-800">{currentName}</span>. Pick a few hints or describe
            it in your own words, and the AI will find a better match.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap gap-2">
          {SUGGESTIONS[category].map((pill) => {
            const active = picked.includes(pill);
            return (
              <button
                key={pill}
                type="button"
                onClick={() => toggle(pill)}
                className={cn(
                  "rounded-full border px-3.5 py-1.5 text-sm font-medium transition",
                  active
                    ? "border-teal-500 bg-teal-500 text-white shadow-sm"
                    : "border-slate-200 bg-white text-slate-700 hover:border-teal-300 hover:bg-teal-50"
                )}
              >
                {pill}
              </button>
            );
          })}
        </div>

        <Textarea
          value={note}
          maxLength={200}
          onChange={(e) => setNote(e.target.value)}
          placeholder="e.g. somewhere quiet near the lake, good for kids"
          className="min-h-24 text-base"
        />

        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={busy}>
            Cancel
          </Button>
          <Button className="bg-gradient-animate" onClick={submit} disabled={busy || !request}>
            {busy ? <Loader2 className="animate-spin" /> : <Sparkles />}
            {busy ? "Finding a match..." : "Update plan"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ChangeSlotDialog;
