import { cn } from "@/lib/utils";
import { visitTags } from "../_data/mockData";
import type { Tag } from "../_types/entities";

type TagPickerProps = {
  label: string;
  value: Tag[];
  onChange: (tags: Tag[]) => void;
  /** Tags already chosen in the sibling array (e.g. notSuggestedFor while editing suggestedFor) — shown disabled to prevent contradictory selections. */
  exclude?: Tag[];
};

const TagPicker = ({ label, value, onChange, exclude = [] }: TagPickerProps) => {
  const toggle = (tag: Tag) => {
    onChange(value.includes(tag) ? value.filter((t) => t !== tag) : [...value, tag]);
  };

  return (
    <div className="grid gap-2">
      <p className="text-sm font-medium">{label}</p>
      <div className="flex flex-wrap gap-2">
        {visitTags.map((tag) => {
          const isExcluded = exclude.includes(tag);
          const isSelected = value.includes(tag);

          return (
            <button
              key={tag}
              type="button"
              disabled={isExcluded}
              onClick={() => toggle(tag)}
              title={isExcluded ? "Already selected in the other tag list" : undefined}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium capitalize transition-colors",
                isSelected
                  ? "border-cyan-500 bg-cyan-500/15 text-cyan-800"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
                isExcluded && "cursor-not-allowed opacity-40 hover:bg-white"
              )}
            >
              {tag}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default TagPicker;
