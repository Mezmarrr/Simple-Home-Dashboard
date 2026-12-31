import { settings } from "./settings";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  CloudSun,
  CloudRain,
  Cloud,
  Sun,
  CloudLightning,
  Maximize2,
  Minimize2,
  Play,
  Pause,
  LocateFixed,
  RotateCcw,
  ExternalLink,
  Plus,
  Minus,
  Wind,
  Droplets,
  ShieldAlert,
  ArrowUpRight,
  AudioLines,
} from "lucide-react";
import { useEntity, weather, power, request, useSession } from "./ha";
import { useGo } from "./ui";
import "./weather.css";

type Row = [string, number, number, number, number, number, number];
type Report = {
  observedUV?: { observed: number; value: number };
  radar?: {
    west: number;
    north: number;
    zoomLevel: number;
    updated: number;
    frames: number[];
  };
  forecast?: { updated: number; hours: Row[]; days: Row[] };
  warnings?: { updated: number; issued: number; items: string[] };
  rain?: {
    updated: number;
    observed: number;
    mm: number;
    closing: boolean;
    history: [string, number][];
  };
};
const { dir, zone, places } = settings.environment;
const bom = "https://www.bom.gov.au/weather-and-climate/warnings-and-alerts",
  radar = "https://www.rainviewer.com/map.html";
const time = (ts: number) =>
  new Date(ts * 1000).toLocaleTimeString("en", {
    timeZone: zone,
    hour: "numeric",
    minute: "2-digit",
  });
const local = () =>
  new Date().toLocaleString("sv-SE", { timeZone: zone }).replace(" ", "T");
const day = (s: string) =>
  new Date(s + "T12:00:00").toLocaleDateString("en", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: zone,
  });
const fresh = (t?: number, max = 2400) =>
  !!t && t <= Date.now() / 1000 && Date.now() / 1000 - t < max;
const show = (n: unknown, u: string) =>
  n != null && Number.isFinite(Number(n)) ? n + u : "—";
function coords(lat: number, lon: number, tile?: Report["radar"]) {
  if (!tile) return { left: "-100%", top: "-100%" };
  const { west, north, zoomLevel } = tile;
  return {
    left: (((lon + 180) / 360) * 2 ** zoomLevel - west) * 100 + "%",
    top:
      ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) *
        2 ** (zoomLevel - 1) -
        north) *
        100 +
      "%",
  };
}
function useReport() {
  const [visible, set] = useState(!document.hidden);
  useEffect(() => {
    const cb = () => set(!document.hidden);
    document.addEventListener("visibilitychange", cb);
    return () => document.removeEventListener("visibilitychange", cb);
  }, []);
  return useQuery({
    queryKey: ["orbit-weather23"],
    enabled: visible && !!dir,
    queryFn: async ({ signal }) => {
      const res = await fetch(
        dir + "report.json?t=" + Math.floor(Date.now() / 60000),
        { cache: "no-store", signal },
      );
      if (!res.ok) throw Error("Weather feed unavailable");
      return (await res.json()) as Report;
    },
    staleTime: 60000,
    refetchInterval: visible ? 120000 : false,
    retry: 1,
  });
}
function Sky({ code }: { code: number }) {
  const [Icon, label] =
    code == null
      ? [Cloud, "Unavailable"]
      : code >= 95
        ? [CloudLightning, "Thunderstorms"]
        : code >= 51
          ? [CloudRain, "Rain or showers"]
          : code >= 45
            ? [Cloud, "Fog"]
            : code >= 3
              ? [Cloud, "Overcast"]
              : code > 0
                ? [CloudSun, "Partly cloudy"]
                : [Sun, "Clear"];
  return <Icon aria-label={label} size={22} />;
}
function MapPanel({ data, widget }: { data?: Report; widget: boolean }) {
  const go = useGo(),
    { user, status } = useSession();
  const [full, expand] = useState(false),
    [run, play] = useState(false),
    [pos, seek] = useState<number | null>(null),
    [inView, setView] = useState(false),
    [mark, pin] = useState(false),
    [broken, fail] = useState<number[]>([]);
  const node = useRef<HTMLDivElement>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const [zoom, setZoom] = useState(1),
    [offset, pan] = useState([0, 0]);
  const points = useRef(new Map<number, number[]>());
  const frames = data?.radar?.frames || [],
    last = frames.length - 1,
    t = frames.includes(pos || 0) ? pos! : frames[last],
    i = frames.indexOf(t);
  const home = useQuery({
    queryKey: ["weather-marker", user, data?.radar?.west, data?.radar?.north],
    enabled: !!data?.radar && mark && status === "Live",
    gcTime: 0,
    queryFn: async () => {
      const { latitude, longitude } = await request<{
        latitude: number;
        longitude: number;
      }>({ type: "get_config" });
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude))
        throw Error();
      const p = coords(latitude, longitude, data?.radar);
      if (
        Object.values(p).some((v) => parseFloat(v) < 0 || parseFloat(v) > 100)
      )
        throw Error();
      return p;
    },
    retry: false,
  });
  useEffect(() => {
    if (full) dialog.current?.showModal();
    const el = node.current!;
    const obs = new IntersectionObserver(([e]) =>
      setView(e.isIntersecting && !document.hidden),
    );
    const change = () => {
      if (document.hidden) {
        play(false);
        setView(false);
      } else {
        obs.unobserve(el);
        obs.observe(el);
      }
    };
    obs.observe(el);
    document.addEventListener("visibilitychange", change);
    return () => {
      obs.disconnect();
      document.removeEventListener("visibilitychange", change);
      points.current.clear();
    };
  }, [full]);
  useEffect(() => {
    if (!run || !inView || last < 1) return;
    const id = setTimeout(
      () => seek(frames[(i + 1) % frames.length]),
      i === last ? 1200 : 620,
    );
    return () => clearTimeout(id);
  }, [run, inView, i, last, frames]);
  function adjust(z: number, x = offset[0], y = offset[1]) {
    z = Math.max(1, Math.min(4, z));
    const b = (z - 1) * 50;
    setZoom(z);
    pan([x, y].map((v) => Math.max(-b, Math.min(b, v))));
  }
  const distance = () => {
    const [a, b] = Array.from(points.current.values());
    return b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 0;
  };
  const button = (name: string, icon: React.ReactNode, click: () => void) => (
    <button type="button" title={name} aria-label={name} onClick={click}>
      {icon}
    </button>
  );
  const panel = (
    <div className="wxRadar" ref={node}>
      <div className="wxHead">
        <h2>Rain radar</h2>
        <div>
          {widget &&
            !full &&
            button("Open Weather", <ArrowUpRight />, () => go("Weather"))}
          {button(
            full ? "Close radar" : "Expand radar",
            full ? <Minimize2 /> : <Maximize2 />,
            () => expand(!full),
          )}
        </div>
      </div>
      <div
        className="wxMap"
        style={{ touchAction: full || zoom > 1 ? "none" : "pan-y" }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          points.current.set(e.pointerId, [e.clientX, e.clientY]);
        }}
        onPointerMove={(e) => {
          const a = points.current.get(e.pointerId);
          if (!a) return;
          const d = distance(),
            el = e.currentTarget;
          points.current.set(e.pointerId, [e.clientX, e.clientY]);
          if (d > 0) adjust((zoom * distance()) / d);
          else if (zoom > 1)
            adjust(
              zoom,
              offset[0] + (100 * (e.clientX - a[0])) / el.clientWidth,
              offset[1] + (100 * (e.clientY - a[1])) / el.clientHeight,
            );
        }}
        onLostPointerCapture={(e) => {
          points.current.delete(e.pointerId);
        }}
        onPointerCancel={(e) => {
          points.current.delete(e.pointerId);
        }}
      >
        <div
          className="wxWorld"
          style={{
            transform:
              "translate(" +
              offset[0] +
              "%," +
              offset[1] +
              "%) scale(" +
              zoom +
              ")",
          }}
        >
          {dir && settings.environment.land && (
            <div
              className="wxLand"
              style={{
                maskImage: "url(" + dir + "region.png)",
                WebkitMaskImage: "url(" + dir + "region.png)",
              }}
            />
          )}
          {inView &&
            frames.map((v, j) =>
              Math.abs(i - j) <= 1 || run ? (
                <img
                  draggable={false}
                  alt=""
                  key={v}
                  src={dir + "r" + v + ".png"}
                  style={{ opacity: v === t ? 0.87 : 0 }}
                  onError={() => fail((old) => [...old.slice(-24), v])}
                  onLoad={() =>
                    fail((old) =>
                      old.includes(v) ? old.filter((x) => x !== v) : old,
                    )
                  }
                />
              ) : null,
            )}
          {places.slice(0, zoom > 1.6 ? 9 : 4).map(([name, lat, lon]) => (
            <span
              key={name}
              style={{
                ...coords(lat, lon, data?.radar),
                transform: "translate(-50%,-50%) scale(" + 1 / zoom + ")",
              }}
            >
              {name}
            </span>
          ))}
          {mark && home.data && (
            <i
              className="wxPin"
              aria-label="Home"
              style={{
                ...home.data,
                transform: "translate(-50%,-50%) scale(" + 1 / zoom + ")",
              }}
            />
          )}
        </div>
        <div className="wxTime">
          {t ? time(t) + "" : "No frames"}
          {!fresh(frames[last], 1500) && " · Delayed"}
        </div>
        <div className="wxTools" onPointerDown={(e) => e.stopPropagation()}>
          {button("Zoom in", <Plus />, () => adjust(zoom + 0.5))}
          {button("Zoom out", <Minus />, () => adjust(zoom - 0.5))}
          {button("Reset map", <RotateCcw />, () => adjust(1))}
          <button
            aria-label="Home marker"
            title="Home marker"
            aria-pressed={mark}
            onClick={() => pin(!mark)}
          >
            <LocateFixed />
          </button>
        </div>
        {(!t || broken.includes(t)) && <b>Radar image unavailable</b>}
      </div>
      <div className="wxTimeline">
        <button
          className="accent"
          disabled={last < 1}
          aria-label={run ? "Pause radar" : "Play radar"}
          onClick={() => play(!run)}
        >
          {run ? <Pause /> : <Play />}
        </button>
        <input
          type="range"
          aria-label="Radar time"
          aria-valuetext={t ? time(t) : "Unavailable"}
          min="0"
          max={Math.max(last, 0)}
          value={Math.max(i, 0)}
          onChange={(e) => {
            play(false);
            seek(frames[+e.target.value]);
          }}
        />
        <button
          onClick={() => {
            play(false);
            seek(null);
          }}
        >
          Latest
        </button>
      </div>
      <div className="wxLegend">
        <small>Light</small>
        <i />
        <small>Heavy</small>
      </div>
      {mark && home.isError && (
        <small>Home coordinates unavailable or outside this map.</small>
      )}
      <small>
        Latest image {t ? time(frames[last]) : "unavailable"} ·{" "}
        <a href="https://www.rainviewer.com/" target="_blank" rel="noreferrer">
          RainViewer
        </a>{" "}
        · Natural Earth
      </small>
      <a href={radar} target="_blank" rel="noreferrer">
        Detailed radar ↗
      </a>
    </div>
  );
  return (
    <article className="panel wxRadarCard">
      {full ? (
        <dialog ref={dialog} onCancel={() => expand(false)} className="wxFull">
          {panel}
        </dialog>
      ) : (
        panel
      )}
    </article>
  );
}
export function RadarWidget() {
  const q = useReport();
  return <MapPanel widget data={q.data} />;
}

export default function Weather() {
  const q = useReport(),
    e = useEntity(weather),
    a = e?.attributes,
    go = useGo();
  const gen = useEntity(power),
    left = useEntity(settings.remaining),
    tomorrow = useEntity(settings.tomorrow);
  const { forecast: f, warnings: w, rain: r } = q.data || {};
  const stamp = local(),
    hour = stamp.slice(0, 13),
    today = stamp.slice(0, 10);
  const hours = f?.hours.filter((row) => row[0] >= hour).slice(0, 24) || [],
    days = f?.days.filter((row) => row[0] >= today).slice(0, 7) || [];
  const station = q.data?.observedUV;
  const uv =
    station && fresh(station.observed, 1200) && Number.isFinite(station.value)
      ? station.value
      : null;
  const rating =
    uv == null
      ? "Unavailable"
      : uv >= 11
        ? "Extreme"
        : uv >= 8
          ? "Very high"
          : uv >= 6
            ? "High"
            : uv >= 3
              ? "Moderate"
              : "Low";
  const alertOK = fresh(w?.updated, 1200) && fresh(w?.issued, 3600);
  const peak = hours.filter((row) => row[6] > 0).sort((a, b) => b[6] - a[6])[0];
  const total = (v: typeof left) =>
    show(v?.state, " " + (v?.attributes.unit_of_measurement || "kWh"));
  return (
    <div className="wxPage">
      {q.isError && (
        <article className="panel wxWide">
          Weather feed unavailable.{" "}
          <button onClick={() => q.refetch()}>Retry</button>
        </article>
      )}
      <div className="wxLead">
        <article className="panel wxCurrent">
          <div className="wxHead">
            <h2>Local weather</h2>
            <CloudSun />
          </div>
          <strong>{show(a?.temperature, a?.temperature_unit || "°C")}</strong>
          <p>{e?.state.replaceAll("-", " ") || "Waiting for weather"}</p>
          <div className="wxPair wxConditions">
            <span>
              <Droplets />
              Humidity <b>{show(a?.humidity, "%")}</b>
            </span>
            <span>
              <Wind />
              Wind{" "}
              <b>{show(a?.wind_speed, " " + (a?.wind_speed_unit || "km/h"))}</b>
            </span>
            <span className="wxUV" title="Observed UV · ARPANSA">
              <Sun />
              UV index{" "}
              <b>
                {uv ?? "—"} · {rating}
              </b>
            </span>
          </div>
          <small>
            Home Assistant ·{" "}
            {e ? time(Date.parse(e.last_updated) / 1000) : "Unavailable"} · UV ·{" "}
            <a
              style={{ display: "inline" }}
              href="https://www.arpansa.gov.au/our-services/monitoring/ultraviolet-radiation-monitoring/ultraviolet-radiation-index"
              target="_blank"
              rel="noreferrer"
            >
              ARPANSA
            </a>{" "}
            {uv != null && station
              ? time(station.observed)
              : "· no recent observation"}
          </small>
        </article>
        <article className="panel wxAlerts">
          <h2>
            <ShieldAlert /> Regional warnings
          </h2>
          {!alertOK ? (
            <p>Warning feed delayed or unavailable. Check BOM directly.</p>
          ) : !w?.items.length ? (
            <p>No entries in the regional feed.</p>
          ) : (
            w.items.map((item, i) => <p key={i}>{item}</p>)
          )}
          <small>
            Statewide · {w ? "Issued " + time(w.issued) + "" : "Not updated"} ·
            Check affected areas and cancellations.
          </small>
          <a href={bom} target="_blank" rel="noreferrer">
            Bureau warnings <ExternalLink size={14} />
          </a>
        </article>
      </div>
      <MapPanel data={q.data} widget={false} />
      <article className="panel wxWide">
        <div className="wxHead">
          <h2>Next 24 hours</h2>
          <small>
            {fresh(f?.updated, 3600)
              ? "Updated " + time(f!.updated) + ""
              : "Forecast delayed"}
          </small>
        </div>
        <div className="wxHours" tabIndex={0} aria-label="Hourly forecast">
          {hours.map(([t, temp, chance, rain, cloud, code]) => (
            <div key={t}>
              <small>{t.slice(11)}</small>
              <Sky code={code} />
              <b>{show(temp, "°")}</b>
              <span>
                <Droplets size={13} />
                {show(chance, "%")}
              </span>
              <small>{show(rain, " mm")}</small>
              <small>Cloud {show(cloud, "%")}</small>
            </div>
          ))}
          {!hours.length && "Hourly forecast unavailable"}
        </div>
      </article>
      <article className="panel">
        <h2>Seven days</h2>
        {days.map(([date, lo, hi, chance, mm, code]) => (
          <div className="wxDay" key={date}>
            <Sky code={code} />
            <b>{date === today ? "Today" : day(date)}</b>
            <span>
              {show(chance, "%")}
              <small>{show(mm, " mm")}</small>
            </span>
            <span>
              {show(lo, "°")} / <b>{show(hi, "°")}</b>
            </span>
          </div>
        ))}
        {!days.length && <p>Daily forecast unavailable</p>}
        <small>
          Forecast rainfall ·{" "}
          <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
            Open-Meteo
          </a>
        </small>
      </article>
      <div className="wxLead">
        <article className="panel">
          <h2>
            <Sun /> Solar outlook
          </h2>
          <div className="wxPair">
            <span>
              Today remaining<b>{total(left)}</b>
            </span>
            <span>
              Tomorrow<b>{total(tomorrow)}</b>
            </span>
          </div>
          <p>
            {show(
              gen?.state,
              " " + (gen?.attributes.unit_of_measurement || "W"),
            )}{" "}
            generating now
          </p>
          {peak && fresh(f?.updated, 3600) && (
            <small>
              Peak forecast sunlight{" "}
              {peak[0].slice(0, 10) === today ? "today" : "tomorrow"} around{" "}
              {peak[0].slice(11)} · {show(peak[4], "%")} cloud
            </small>
          )}
        </article>
        <article className="panel">
          <h2>
            <CloudRain /> Local rainfall
          </h2>
          <p>
            {fresh(r?.observed, 5400)
              ? show(r!.mm, " mm") +
                (r!.closing ? " · 24 hours ending at 9 am" : " since 9 am")
              : "Station reading delayed"}
          </p>
          <small>
            BOM station · {r ? time(r.observed) : "Awaiting observations"}
          </small>
          <details>
            <summary>Daily totals ending at 9 am</summary>
            {r?.history
              .slice()
              .reverse()
              .map(([s, v]) => (
                <div className="record" key={s}>
                  <span>{day(s)}</span>
                  <b>{v} mm</b>
                </div>
              ))}
          </details>
        </article>
      </div>
      <article className="panel wxWide wxAsk">
        <h2>
          <AudioLines /> Ask Jarvis
        </h2>
        <div className="wrap">
          {weatherQuestions.map((x) => (
            <button
              key={x}
              onClick={() => {
                pendingQuestion = x;
                go("Jarvis");
              }}
            >
              {x}
              <ArrowUpRight size={15} />
            </button>
          ))}
        </div>
        <small>
          Radar shows past observations. Check official warnings before making
          safety decisions.
        </small>
      </article>
    </div>
  );
}
export const weatherQuestions = [
  "Is rain heading our way?",
  "Should I bring the washing in?",
  "Are there any storm warnings?",
  "Solar outlook",
  "How much rain have we had?",
];
let pendingQuestion = "";
export function takeQuestion() {
  const q = pendingQuestion;
  pendingQuestion = "";
  return q;
}
