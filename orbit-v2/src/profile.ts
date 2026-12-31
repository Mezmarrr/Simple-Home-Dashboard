import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { request, rooms, useSession, enabled } from "./ha";
export const themes = ["Orbit", "Pearl", "Dune", "Ember", "Reef", "Iris"];
export const pages = [
  "House",
  "Family",
  "Garden",
  "Cameras",
  "Weather",
  "Vacuum",
  "Contents",
  "Budget",
  "Energy",
  "Jarvis",
  "Servers",
  "Settings",
];
export const labels: Record<string, string> = {
  scene: "House view",
  lights: "Lighting",
  solar: "Solar",
  stats: "At a glance",
  air: "Air purifier",
  ask: "Ask Jarvis",
  favourites: "Favourite devices",
  shortcuts: "Page shortcuts",
  agenda: "Coming up",
  tasks: "Family tasks",
  weather: "Weather",
  usage: "Lighting energy",
};
export const core = Object.keys(labels).slice(0, 6);
export type Profile = {
  name: string;
  photo: string;
  theme: string;
  widgets: string[];
  wide: string[];
  devices: string[];
  shortcuts: string[];
  nav: string[];
  rooms: string[];
  hiddenRooms: string[];
  custom: boolean;
  compact: boolean;
  plan: boolean;
  revision: string;
};
const key = "orbit_home_22";
export const defaults = (theme = "Orbit"): Profile => ({
  name: "",
  photo: "",
  theme,
  widgets: core,
  wide: ["scene"],
  devices: [],
  shortcuts: ["Family", "Cameras", "Jarvis"],
  nav: [
    "House",
    "Family",
    "Cameras",
    "Jarvis",
    ...pages.filter(
      (x) => !["House", "Family", "Cameras", "Jarvis"].includes(x),
    ),
  ],
  rooms: Object.keys(rooms),
  hiddenRooms: [],
  custom: false,
  compact: false,
  plan: false,
  revision: "",
});
function normalize(input: Partial<Profile> | undefined, base: Profile) {
  const p = input || {};
  const list = (xs: unknown, allowed: string[], fallback: string[] = []) =>
    Array.isArray(xs)
      ? [...new Set(xs.filter((x) => allowed.includes(x)))]
      : fallback;
  const all = (xs: unknown, allowed: string[]) => [
    ...new Set([...list(xs, allowed), ...allowed]),
  ];
  const widgets = list(p.widgets, Object.keys(labels), core);
  return {
    ...base,
    revision: typeof p.revision === "string" ? p.revision : "",
    theme: themes.includes(p.theme || "") ? p.theme! : base.theme,
    name: typeof p.name === "string" ? p.name.slice(0, 36) : "",
    photo:
      typeof p.photo === "string" &&
      p.photo.length < 40000 &&
      /^data:image\/jpeg;base64,[\w+/=]+$/.test(p.photo)
        ? p.photo
        : "",
    widgets: widgets.length ? widgets : core,
    wide: list(p.wide, Object.keys(labels), base.wide),
    devices: Array.isArray(p.devices)
      ? [
          ...new Set(
            p.devices.filter(
              (x) =>
                typeof x === "string" &&
                /^(light|switch|fan)\.[a-z0-9_]+$/.test(x),
            ),
          ),
        ].slice(0, 12)
      : [],
    shortcuts: list(p.shortcuts, pages.slice(1), base.shortcuts),
    nav: ["House", ...all(p.nav, base.nav.slice(1))],
    rooms: all(p.rooms, base.rooms),
    hiddenRooms: list(p.hiddenRooms, base.rooms, []),
    custom: p.custom === true,
    compact: p.compact === true,
    plan: p.plan === true,
  };
}
export function useProfile() {
  const { user, status } = useSession(),
    client = useQueryClient(),
    [saving, busy] = useState(false);
  const queryKey = ["profile", user],
    cache = "orbit2.look." + user;
  let initial = "Orbit";
  try {
    const raw =
      localStorage.getItem(cache) ||
      localStorage.getItem("house.look." + user) ||
      "";
    initial =
      themes.find((x) => x.toLowerCase() === raw.toLowerCase()) || initial;
  } catch {}
  const base = defaults(initial);
  const read = async () =>
    normalize(
      (
        await request<{ value?: Profile }>({
          type: "frontend/get_user_data",
          key,
        })
      ).value,
      base,
    );
  const q = useQuery({
    queryKey,
    queryFn: read,
    enabled: !!user && status === "Live",
    refetchInterval: 60000,
    staleTime: 10000,
  });
  async function save(draft: Profile) {
    if (!user || !enabled() || saving)
      throw Error("Reconnect to Home Assistant and retry.");
    busy(true);
    try {
      await client.cancelQueries({ queryKey });
      const newest = await read();
      if (newest.revision !== draft.revision) {
        client.setQueryData(queryKey, newest);
        throw Error(
          "This profile changed on another screen. Close the editor and reopen it to see the latest layout.",
        );
      }
      const value = normalize(
        {
          ...draft,
          revision:
            Date.now().toString(36) + "-" + Math.random().toString(36).slice(2),
        },
        base,
      );
      await request({ type: "frontend/set_user_data", key, value });
      client.setQueryData(queryKey, value);
      try {
        localStorage.setItem(cache, value.theme);
      } catch {}
    } finally {
      busy(false);
    }
  }
  return {
    profile: q.data || base,
    ready: !!q.data && status === "Live",
    saving,
    save,
    retry: q.refetch,
    error: q.isError,
  };
}
