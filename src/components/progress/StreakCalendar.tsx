"use client";

import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useProgress } from "@/hooks/useProgress";
import { cn } from "@/lib/utils";
import { HEAT, HeatLegend } from "./heat";

export function StreakCalendar({ days = 30 }: { days?: number }) {
  const { getStreakCalendar } = useProgress();

  const calendar = useMemo(
    () => getStreakCalendar(days),
    [days, getStreakCalendar],
  );

  const getIntensity = (count: number) => {
    return HEAT[Math.min(Math.max(count, 0), 3)];
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Activity</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap gap-1">
          {calendar.map((day) => (
            <div
              key={day.date}
              className={cn(
                "h-3 w-3 rounded-[3px] transition-colors",
                getIntensity(day.count),
              )}
              title={`${day.date}: ${day.count} problem${day.count !== 1 ? "s" : ""} completed`}
            />
          ))}
        </div>
        <HeatLegend className="mt-3" />
      </CardContent>
    </Card>
  );
}
