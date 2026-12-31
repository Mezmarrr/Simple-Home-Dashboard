import SolarFlow from "./SolarFlow";
import { Fragment } from "react";
import type { Profile } from "./profile";
import { Personal } from "./Personal";
import { settings } from "./settings";
import { memo, useState } from "react";
import {
  Lightbulb,
  Sun,
  CloudSun,
  Camera,
  Sunset,
  Layers,
  House,
  Maximize2,
  Minimize2,
  Wind,
  ArrowUpRight,
  Activity,
  Power,
} from "lucide-react";
import {
  useSession,
  useEntity,
  current,
  ids,
  rooms,
  down,
  weather,
  power,
  solar,
  service,
  available,
  asNumber,
  mapId,
} from "./ha";
import { useHistory } from "./history";
import { useGo, notice } from "./ui";
const show = (x?: string) => (available(x) ? x! : "—");
const time = (v: string) =>
  isFinite(Date.parse(v))
    ? new Date(v).toLocaleTimeString("en", {
        hour: "numeric",
        minute: "2-digit",
      })
    : "—";
function useLights() {
  useSyncExternalStore(subscribeLights, current, current);
  return ids.map((id) => current()[id]);
}
import { useSyncExternalStore } from "react";
import { subscribeLights } from "./ha";
function useCounts() {
  const all = useLights(),
    bulbs = all.slice(0, down.length),
    known = bulbs.filter((x) => ["on", "off"].includes(x?.state)).length;
  return {
    availableLights: all.filter((x) => ["on", "off"].includes(x?.state)).length,
    n: all.filter((x) => x?.state === "on").length,
    watts: bulbs.filter((x) => x?.state === "on").length * settings.watts,
    known,
  };
}
async function toggle(list: string[]) {
  const ready = list.filter((id) =>
    ["on", "off"].includes(current()[id]?.state),
  );
  if (!ready.length) return notice("No lights available");
  const action = ready.some((id) => current()[id].state === "on")
    ? "turn_off"
    : "turn_on";
  try {
    await service(ready[0].split(".")[0], action, ready);
  } catch {
    notice("Light command failed. Check the connection.");
  }
}
const Marker = memo(function Marker({
  id,
  x,
  y,
}: {
  id: string;
  x: number;
  y: number;
}) {
  const light = useEntity(id),
    { write } = useSession();
  if (!light) return null;
  const name = light.attributes.friendly_name || id;
  return (
    <button
      className={"pin " + light.state}
      style={{ left: x + "%", top: y + "%" }}
      aria-label={name + " " + light.state}
      title={name + " · " + light.state}
      onClick={() =>
        write ? toggle([id]) : notice(name + " · " + light.state + " · Offline")
      }
    >
      <Lightbulb size={14} />
    </button>
  );
});
function HouseView({ floor = false }: { floor?: boolean }) {
  const [plan, setPlan] = useState(floor),
    [big, setBig] = useState(false);
  const map = useEntity(mapId)?.state || settings.pins,
    sun = useEntity("sun.sun"),
    night = sun?.state === "below_horizon";
  const url = "../orbit/assets/";
  return (
    <article
      className={"scene panel " + (big ? "big" : "")}
      onKeyDown={(e) => {
        if (e.key === "Escape") setBig(false);
      }}
    >
      <div className="sceneBody">
        <img
          className={night && !plan ? "night" : ""}
          src={url + "roof.svg"}
          alt="Aerial house view"
        />
        {!plan && <SolarFlow />}
        {plan && (
          <>
            <img src={url + "plan.svg"} alt="Room plan" />
            <img src={url + "labels.svg"} alt="" />
          </>
        )}
        {map
          .split("|")
          .slice(1)
          .map((row) => {
            const m = /^(\d+|light\.[a-z0-9_]+):(\d+),(\d+)$/.exec(row);
            if (!m || +m[2] > 10000 || +m[3] > 10000) return null;
            const id = ids[Number(m[1])] || m[1];
            if (!ids.includes(id)) return null;
            return <Marker key={id} id={id} x={+m[2] / 100} y={+m[3] / 100} />;
          })}
      </div>
      <div className="sceneBar">
        <div className="switcher">
          {[House, Layers].map((Icon, i) => (
            <button
              key={i}
              aria-pressed={plan === !!i}
              onClick={() => setPlan(!!i)}
            >
              <Icon size={16} />
              {i ? "Floor plan" : "House"}
            </button>
          ))}
        </div>
        <button
          aria-label={big ? "Exit expanded view" : "Expand view"}
          onClick={() => setBig(!big)}
        >
          {big ? <Minimize2 /> : <Maximize2 />}
        </button>
      </div>
    </article>
  );
}
function roomSummary(group: string[]) {
  const known = group.filter((id) =>
    ["on", "off"].includes(current()[id]?.state),
  );
  const count = known.filter((id) => current()[id].state === "on").length;
  return {
    count,
    label: known.length
      ? count +
        " of " +
        group.length +
        " on" +
        (known.length < group.length ? " · partial" : "")
      : "Unavailable",
  };
}
export function Lighting({ order = Object.keys(rooms) }: { order?: string[] }) {
  const { watts, known } = useCounts(),
    { write } = useSession();
  return (
    <article className="panel lighting">
      <div className="line">
        <h2>Lighting</h2>
        <button
          aria-label="Choose lighting rooms"
          onClick={() => window.dispatchEvent(new Event("orbit:rooms"))}
        >
          Rooms
        </button>
        <span className="badge">
          {known ? watts + " W" : "—"} est.
          {known < down.length ? " · partial" : ""}
        </span>
      </div>
      <div className="roomGrid">
        {order.map((name) => {
          const list = rooms[name as keyof typeof rooms];
          const { count, label } = roomSummary(list);
          return (
            <button
              key={name}
              role="switch"
              aria-checked={!!count}
              disabled={!write || label === "Unavailable"}
              onClick={() => toggle(list)}
            >
              <Lightbulb />
              <span>
                {name}
                <small>{label}</small>
              </span>
              <i />
            </button>
          );
        })}
      </div>
      <small>{settings.watts} W per downlight · excludes outdoor lights</small>
    </article>
  );
}
export function SolarPanel() {
  const p = useEntity(power),
    total = useEntity(solar),
    hist = useHistory();
  const curve = hist?.curve || [],
    max = Math.max(1, ...curve.filter(Number.isFinite));
  return (
    <article className="panel solar">
      <div className="line">
        <h2>
          <Sun /> Solar
        </h2>
        <span className="badge">Today</span>
      </div>
      <div className="solarRead">
        <div>
          <small>Generating now</small>
          <b>
            {show(p?.state)} <em>{p?.attributes.unit_of_measurement || "W"}</em>
          </b>
        </div>
        <div>
          <small>Energy today</small>
          <b>
            {show(total?.state)}{" "}
            <em>{total?.attributes.unit_of_measurement || "kWh"}</em>
          </b>
        </div>
      </div>
      {curve.some(Number.isFinite) ? (
        <>
          <div
            className="chart"
            role="img"
            aria-label="Peak generation in each 15 minute period since midnight"
          >
            {curve.map((v, i) => (
              <i
                key={i}
                title={
                  Math.floor(i / 4) +
                  ":" +
                  String((i % 4) * 15).padStart(2, "0") +
                  " · " +
                  (Number.isFinite(v) ? v + " W" : "unavailable")
                }
                style={{
                  height:
                    (Number.isFinite(v) ? Math.max(3, (v / max) * 100) : 0) +
                    "%",
                }}
              />
            ))}
          </div>
          <div className="line">
            <small>Midnight</small>
            <small>Peak {Math.max(...curve.filter(Number.isFinite))} W</small>
            <small>Now</small>
          </div>
        </>
      ) : (
        <small>No generation history yet</small>
      )}
    </article>
  );
}
function Summary() {
  const w = useEntity(weather),
    sun = useEntity("sun.sun"),
    { cameras, status } = useSession(),
    { n, availableLights } = useCounts(),
    go = useGo();
  const rising = sun?.state === "below_horizon";
  const items = [
    {
      icon: CloudSun,
      label: "Outside",
      v: (w?.attributes.temperature ?? "—") + "°",
      note: show(w?.state)
        .replace("partlycloudy", "Partly cloudy")
        .replaceAll("-", " "),
      to: "Energy",
    },
    {
      icon: Lightbulb,
      label: "Lights on",
      v: status === "Live" && availableLights ? n : "—",
      note: availableLights + " of " + ids.length + " reporting",
      to: "Energy",
    },
    {
      icon: Sunset,
      label: rising ? "Sunrise" : "Sunset",
      v: time(sun?.attributes[rising ? "next_rising" : "next_setting"]),
      note: "Next solar event",
      to: "Energy",
    },
    {
      icon: Camera,
      label: "Cameras",
      v: status === "Live" ? cameras.length : "—",
      note: "Open camera wall",
      to: "Cameras",
    },
  ];
  return (
    <section className="summaries">
      {items.map((x) => (
        <button key={x.label} className="panel stat" onClick={() => go(x.to)}>
          <span className="line">
            {x.label}
            <x.icon />
          </span>
          <strong>{x.v}</strong>
          <small>{x.note}</small>
        </button>
      ))}
    </section>
  );
}
export function Air() {
  const fan = useEntity(settings.fan),
    pm = useEntity(settings.particles),
    { write } = useSession();
  return (
    <article className="panel air">
      <div className="line">
        <h2>
          <Wind /> Air purifier
        </h2>
        <button
          disabled={!write || !available(fan?.state)}
          onClick={() => toggle([settings.fan])}
        >
          <Power size={16} />
          {show(fan?.state)}
        </button>
      </div>
      <p>Mode · {fan?.attributes.preset_mode || "No mode reported"}</p>
      <strong>
        {show(pm?.state)} <em>µg/m³ PM2.5</em>
      </strong>
    </article>
  );
}
export function Energy({ profile }: { profile: Profile }) {
  const stats = useHistory(),
    { watts, known } = useCounts();
  return (
    <div className="split">
      <SolarPanel />
      <article className="panel">
        <h2>
          <Activity /> Downlight estimate
        </h2>
        <strong>{known ? watts + " W" : "—"}</strong>
        <p>
          {stats
            ? stats.kwh.toFixed(3) +
              " kWh since midnight" +
              (stats.partial ? " · partial" : "")
            : "History unavailable"}
        </p>
        <small>
          {known} of {down.length} bulbs reporting. Uses on-time at{" "}
          {settings.watts} W each. Dimming and standby are excluded. History
          refreshes every five minutes.
        </small>
      </article>
      <Lighting
        order={profile.rooms.filter((r) => !profile.hiddenRooms.includes(r))}
      />
      <Air />
    </div>
  );
}
export default function Home({ profile: p }: { profile: Profile }) {
  const go = useGo();
  const cards: Record<string, React.ReactNode> = {
    scene: <HouseView key={String(p.plan)} floor={p.plan} />,
    lights: <Lighting order={p.rooms} />,
    solar: <SolarPanel />,
    stats: <Summary />,
    air: <Air />,
    ask: (
      <button className="panel ask" onClick={() => go("Jarvis")}>
        <span>
          <b>Ask Jarvis</b>
          <small>Briefings, questions and reminders</small>
        </span>
        <ArrowUpRight />
      </button>
    ),
  };
  if (!p.custom)
    return (
      <div className="overview">
        {Object.entries(cards).map(([k, v]) => (
          <Fragment key={k}>{v}</Fragment>
        ))}
      </div>
    );
  return (
    <div className="customHome">
      {p.widgets.map((x) => (
        <div
          className={p.wide.includes(x) ? "widget wide" : "widget"}
          data-widget={x}
          key={x}
        >
          {cards[x] || <Personal kind={x} p={p} />}
        </div>
      ))}
    </div>
  );
}
