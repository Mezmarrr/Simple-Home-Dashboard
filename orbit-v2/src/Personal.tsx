import { settings } from "./settings";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowUpRight,
  CloudSun,
  ListChecks,
  Star,
  Power,
  CalendarDays,
  Zap,
} from "lucide-react";
import { useGo, notice } from "./ui";
import {
  request,
  weather,
  useEntity,
  useSession,
  service,
  available,
} from "./ha";
import { useHistory } from "./history";
import type { Profile } from "./profile";
export function Avatar({ p }: { p: Profile }) {
  const letters = p.name
    .split(/\s+/)
    .map((s) => s[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  if (!letters && !p.photo) return null;
  return p.photo ? (
    <img className="portrait" src={p.photo} alt="" />
  ) : (
    <span aria-hidden className="portrait">
      {letters}
    </span>
  );
}
function Device({ id }: { id: string }) {
  const e = useEntity(id),
    [busy, set] = useState(false),
    { write } = useSession();
  const on = e?.state === "on",
    ready = on || e?.state === "off";
  async function run() {
    if (!ready || busy) return;
    set(true);
    try {
      await service(id.split(".")[0], on ? "turn_off" : "turn_on", id);
    } catch {
      notice(
        "Could not control that device. Check its availability and your permissions.",
      );
    } finally {
      set(false);
    }
  }
  return (
    <button disabled={!write || busy || !ready} onClick={run} aria-pressed={on}>
      <Power />
      <span>
        {e?.attributes.friendly_name || id}
        <small>
          {busy ? "Sending…" : ready ? (on ? "On" : "Off") : "Unavailable"}
        </small>
      </span>
    </button>
  );
}
function Tasks() {
  const { user, status } = useSession(),
    go = useGo();
  const { data, isError } = useQuery({
    queryKey: ["family", user],
    enabled: status === "Live",
    queryFn: () =>
      request<{
        data?: {
          chores?: {
            person: string;
            name: string;
            done: boolean;
            due: string;
          }[];
        };
      }>({ type: "family_hub/board" }),
    refetchInterval: 30000,
    staleTime: 1500,
  });
  const tasks = (data?.data?.chores || [])
    .filter((x) => !x.done)
    .sort((a, b) => (a.due || "").localeCompare(b.due || ""));
  return (
    <article className="panel">
      <div className="line">
        <h2>
          <ListChecks /> Family tasks
        </h2>
        <button onClick={() => go("Family")}>
          Family <ArrowUpRight />
        </button>
      </div>
      {isError ? (
        <p>Family Hub unavailable</p>
      ) : !data ? (
        <p>Loading…</p>
      ) : !tasks.length ? (
        <p>All caught up</p>
      ) : (
        tasks.slice(0, 4).map((x, i) => (
          <div className="record" key={i}>
            <b>{x.name}</b>
            <small>{[x.person, x.due].filter(Boolean).join(" · ")}</small>
          </div>
        ))
      )}
    </article>
  );
}
function Upcoming() {
  const state = useEntity(settings.planner);
  const items: { title: string; at: string; day: string; until: number }[] =
    state?.attributes.events || [];
  const upcoming = items.filter((x) => x.until > Date.now() / 1000).slice(0, 4);
  return (
    <article className="panel">
      <h2>
        <CalendarDays /> Coming up
      </h2>
      {!state || !(Date.now() - Date.parse(state.state) < 2100000) ? (
        <p>Waiting for a current planner report.</p>
      ) : !upcoming.length ? (
        <p>Nothing scheduled.</p>
      ) : (
        upcoming.map((x, i) => (
          <div className="record" key={i}>
            <b>{x.title}</b>
            <small>
              {x.day} · {x.at}
            </small>
          </div>
        ))
      )}
    </article>
  );
}
function Usage() {
  const h = useHistory();
  return (
    <article className="panel">
      <h2>
        <Zap /> Lighting energy
      </h2>
      <strong>{h ? h.kwh.toFixed(3) : "—"} kWh</strong>
      <small>Estimated since midnight{h?.partial ? " · partial" : ""}</small>
    </article>
  );
}
function Forecast() {
  const e = useEntity(weather),
    a = e?.attributes;
  return (
    <article className="panel">
      <h2>
        <CloudSun /> Weather
      </h2>
      <strong>
        {a?.temperature ?? "—"}
        {a?.temperature_unit || "°C"}
      </strong>
      <p>
        {available(e?.state)
          ? e!.state.replaceAll("-", " ")
          : "Weather unavailable"}
      </p>
      <small>
        {[
          a?.humidity != null ? "Humidity " + a.humidity + "%" : "",
          a?.wind_speed != null
            ? "Wind " + a.wind_speed + " " + (a.wind_speed_unit || "")
            : "",
        ]
          .filter(Boolean)
          .join(" · ")}
      </small>
    </article>
  );
}
export function Personal({ kind, p }: { kind: string; p: Profile }) {
  const go = useGo();
  if (kind === "weather") return <Forecast />;
  if (kind === "usage") return <Usage />;
  if (kind === "tasks") return <Tasks />;
  if (kind === "agenda") return <Upcoming />;
  const fav = kind === "favourites";
  return (
    <article className="panel">
      <h2>
        {fav ? (
          <>
            <Star /> Favourite devices
          </>
        ) : (
          "Shortcuts"
        )}
      </h2>
      <div className="quickGrid">
        {fav
          ? p.devices.map((id) => <Device key={id} id={id} />)
          : p.shortcuts.map((x) => (
              <button key={x} onClick={() => go(x)}>
                {x}
                <ArrowUpRight />
              </button>
            ))}
      </div>
      {!(fav ? p.devices : p.shortcuts).length && (
        <small>
          Choose {fav ? "devices" : "pages"} in Design → Favourites.
        </small>
      )}
    </article>
  );
}
