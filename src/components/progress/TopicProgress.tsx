"use client";

import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useProgress } from "@/hooks/useProgress";
import { getTopicBySlug } from "@/data/topics";

export function TopicProgress() {
  const { getTopicProgressStats } = useProgress();

  const stats = useMemo(() => getTopicProgressStats(), [getTopicProgressStats]);

  if (stats.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Topic Progress</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-[14px] leading-[22px] text-muted-foreground">
            Start solving problems to see your progress by topic!
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Topic Progress</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {stats.slice(0, 5).map((stat) => {
          const topic = getTopicBySlug(stat.topic);
          return (
            <div key={stat.topic}>
              <div className="flex items-center justify-between mb-1">
                <span className="flex items-center gap-2 text-label font-medium">
                  <span>{topic?.icon || "📚"}</span>
                  {topic?.name || stat.topic}
                </span>
                <span className="text-mono-sm text-muted-foreground tabular">
                  {stat.completed}/{stat.attempted}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-surface-container-high">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${stat.percentage}%` }}
                />
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
