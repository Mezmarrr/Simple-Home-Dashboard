import { settings } from "./settings";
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
let cached: Stats | undefined;
let pending: Promise<Stats> | undefined;
function load() {
  const end = Date.now(),
    start = new Date(end).setHours(0, 0, 0, 0);
  if (cached && cached.at >= start && end - cached.at < 300000)
    return Promise.resolve(cached);
  return (pending ??= request<Record<string, Row[]>>({
    type: "history/history_during_period",
    start_time: new Date(start).toISOString(),
    end_time: new Date(end).toISOString(),
    include_start_time_state: true,
    entity_ids: [power, ...down],
    minimal_response: false,
    no_attributes: true,
    significant_changes_only: false,
  })
    .then((data) => {
      const bulbs = down.map((id) => energy(data[id] || [], start, end));
      const curve = Array<number>(Math.ceil((end - start) / 900000)).fill(NaN);
      for (const p of points(data[power] || [])) {
        const index = Math.floor((p.t - start) / 900000);
        if (index >= 0 && index < curve.length && Number.isFinite(Number(p.s)))
          curve[index] = Math.max(curve[index] || 0, Number(p.s));
      }
      return (cached = {
        at: end,
        curve,
        kwh: bulbs.reduce((sum, b) => sum + b.kwh, 0),
        partial: bulbs.some((b) => b.gaps),
      });
    })
    .finally(() => (pending = undefined)));
}
export function useHistory() {
  const { status } = useSession(),
    [stats, set] = useState<Stats>();
  useEffect(() => {
    if (status !== "Live") {
      set(undefined);
      return;
    }
    let active = true;
    const refresh = () => {
      if (!document.hidden)
        load()
          .then((v) => {
            if (active) set(v);
          })
          .catch(() => {
            if (active) set(undefined);
          });
    };
    refresh();
    const id = setInterval(refresh, 60000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      active = false;
      clearInterval(id);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [status]);
  return stats;
}
