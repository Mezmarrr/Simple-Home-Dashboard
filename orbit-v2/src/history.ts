import { settings } from "./settings";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { request, down, power, useSession } from "./ha";
export type Row = {
  s?: string;
  state?: string;
  lu?: number;
  lc?: number;
  last_updated?: string;
};
export function points(rows: Row[]) {
  return rows
    .map((r) => ({
      t:
        r.lu || r.lc
          ? (r.lu ?? r.lc!) * 1000
          : Date.parse(r.last_updated || ""),
      s: r.s ?? r.state,
    }))
    .filter((x) => isFinite(x.t))
    .sort((a, b) => a.t - b.t);
}
export function energy(rows: Row[], begin: number, end: number) {
  let last: string | undefined,
    t = begin,
    ms = 0,
    gaps = false;
  function add(to: number) {
    if (to > t) {
      if (last === "on") ms += to - t;
      else if (last !== "off") gaps = true;
      t = to;
    }
  }
  for (const p of points(rows)) {
    if (p.t > end) break;
    add(p.t);
    last = p.s;
  }
  add(end);
  return { kwh: (ms * settings.watts) / 3600000000, gaps };
}
type Stats = { at: number; curve: number[]; kwh: number; partial: boolean };
function load(): Promise<Stats> {
  const end = Date.now(),
    start = new Date(end).setHours(0, 0, 0, 0);
  return request<Record<string, Row[]>>({
    type: "history/history_during_period",
    start_time: new Date(start).toISOString(),
    end_time: new Date(end).toISOString(),
    include_start_time_state: true,
    entity_ids: [power, ...down],
    minimal_response: false,
    no_attributes: true,
    significant_changes_only: false,
  }).then((data) => {
    const bulbs = down.map((id) => energy(data[id] || [], start, end));
    const curve = Array<number>(Math.ceil((end - start) / 900000)).fill(NaN);
    for (const p of points(data[power] || [])) {
      const index = Math.floor((p.t - start) / 900000);
      if (index >= 0 && index < curve.length && Number.isFinite(Number(p.s)))
        curve[index] = Math.max(curve[index] || 0, Number(p.s));
    }
    return {
      at: end,
      curve,
      kwh: bulbs.reduce((sum, b) => sum + b.kwh, 0),
      partial: bulbs.some((b) => b.gaps),
    };
  });
}
export function useHistory() {
  const { status, user } = useSession();
  const day = new Date().setHours(0, 0, 0, 0);
  const result = useQuery({
    queryKey: ["history", user, day],
    queryFn: load,
    enabled: status === "Live",
    staleTime: 300000,
    refetchInterval: 300000,
  });
  return status === "Live" ? result.data : undefined;
}
