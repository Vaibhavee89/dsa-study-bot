import { cn } from "@/lib/utils";

/** Activity intensity ramp (0, 1, 2, 3+ problems) shared by calendars. */
export const HEAT = [
  "bg-surface-container-high",
  "bg-success/25",
  "bg-success/60",
  "bg-success",
] as const;

export function HeatLegend({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex items-center justify-end gap-1.5 text-label-sm text-muted-foreground",
        className,
      )}
    >
      <span>Less</span>
      {HEAT.map((tone) => (
        <span key={tone} className={cn("h-3 w-3 rounded-[3px]", tone)} />
      ))}
      <span>More</span>
    </div>
  );
}
