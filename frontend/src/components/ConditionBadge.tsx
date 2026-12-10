import type { Condition } from "../types";

const STYLES: Record<Condition, string> = {
  green: "border-green-700/40 bg-green-50 text-green-800",
  yellow: "border-yellow-700/40 bg-yellow-50 text-yellow-800",
  red: "border-red-700/40 bg-red-50 text-red-800",
};

const SWATCH: Record<Condition, string> = {
  green: "bg-green-600",
  yellow: "bg-yellow-500",
  red: "bg-red-600",
};

const LABELS: Record<Condition, string> = {
  green: "Green",
  yellow: "Yellow",
  red: "Red",
};

// Square swatch + word, like a condition tag tied to the item. The word is
// always shown so the badge reads without relying on color.
export default function ConditionBadge({ condition }: { condition: Condition }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-semibold ${STYLES[condition]}`}>
      <span aria-hidden className={`h-2.5 w-2.5 rounded-[1px] ${SWATCH[condition]}`} />
      {LABELS[condition]}
    </span>
  );
}
