import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api } from "../../api/client";
import { unwrap } from "../../api/envelope";
import type { components } from "../../api/schema.gen";

export type VisitStats = components["schemas"]["VisitStats"];
export type VisitCounts = components["schemas"]["VisitCounts"];
export type DayVisits = components["schemas"]["DayVisits"];

export interface VisitStatsParams {
  from: string;
  to: string;
  placeId?: string;
}

export function useVisitStats({ from, to, placeId }: VisitStatsParams) {
  return useQuery({
    queryKey: ["visitStats", from, to, placeId ?? ""],
    queryFn: () =>
      unwrap<VisitStats>(
        api.GET("/manage/stats", { params: { query: { from, to, place_id: placeId || undefined } } }),
      ),
    placeholderData: keepPreviousData,
  });
}
