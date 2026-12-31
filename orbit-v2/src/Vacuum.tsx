import { settings } from "./settings";
import { useEffect, useState, useRef } from "react";
import {
  Bot,
  Play,
  Pause,
  House,
  LocateFixed,
  Maximize2,
  RefreshCw,
  Square,
  X,
  BatteryCharging,
  Check,
} from "lucide-react";
import { available, getToken, service, useEntity, useSession } from "./ha";
import "./vacuum.css";

const { vacuum, cam } = settings.robot;
const pretty = (x?: string) =>
  x ? x.replaceAll("_", " ").replace(/^./, (s) => s.toUpperCase()) : "—";
const useMetric = (name: string) => useEntity(settings.robot.metrics + name);
function Metric({ id, title }: { id: string; title: string }) {
  const e = useMetric(id);
  return (
    <div>
      <small>{title}</small>
      <b>
        {available(e?.state)
          ? pretty(e?.state) + " " + (e?.attributes.unit_of_measurement || "")
          : "—"}
      </b>
    </div>
  );
}
function MapView() {
  const camera = useEntity(cam),
    { status } = useSession();
  const [src, show] = useState(""),
    [failed, fail] = useState(false),
    [seq, reload] = useState(0);
  const big = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (status !== "Live" || !available(camera?.state)) {
      show("");
      return;
    }
    let current = "",
      alive = true,
      pending = false;
    const ctrl = new AbortController();
    async function read() {
      if (document.hidden || pending || !alive) return;
      pending = true;
      try {
        const token = await getToken();
        const r = await fetch("/api/camera_proxy/" + cam, {
          headers: { Authorization: "Bearer " + token },
          cache: "no-store",
          redirect: "error",
          signal: AbortSignal.any([ctrl.signal, AbortSignal.timeout(15000)]),
        });
        if (!r.ok || !r.headers.get("Content-Type")?.startsWith("image/"))
          throw Error();
        const data = await r.blob();
        if (!alive) return;
        const old = current;
        current = URL.createObjectURL(data);
        show(current);
        fail(false);
        if (old) URL.revokeObjectURL(old);
      } catch {
        if (alive) fail(true);
      } finally {
        pending = false;
      }
    }
    void read();
    const timer = setInterval(read, 30000);
    document.addEventListener("visibilitychange", read);
    return () => {
      alive = false;
      clearInterval(timer);
      ctrl.abort();
      document.removeEventListener("visibilitychange", read);
      if (current) URL.revokeObjectURL(current);
    };
  }, [status, seq, available(camera?.state)]);
  return (
    <article className="panel botMap">
      <div className="line">
        <h2>Cleaning map</h2>
        <div className="wrap">
          <button aria-label="Refresh map" onClick={() => reload(seq + 1)}>
            <RefreshCw />
          </button>
          <button
            aria-label="Expand map"
            disabled={!src}
            onClick={() => big.current?.showModal()}
          >
            <Maximize2 />
          </button>
        </div>
      </div>
      {src ? (
        <img
          className="botImage"
          alt="Vacuum cleaning map"
          src={src}
          onError={() => fail(true)}
        />
      ) : (
        <p>
          {failed || !available(camera?.state)
            ? "Map unavailable. Check the vacuum connection."
            : "Reading map…"}
        </p>
      )}
      <small>
        {failed
          ? "Could not refresh the map."
          : src
            ? "Dreame · refreshes every 30 seconds while visible"
            : ""}
      </small>
      <dialog ref={big}>
        <button aria-label="Close map" onClick={() => big.current?.close()}>
          <X />
          Close
        </button>
        {src && <img src={src} alt="Expanded cleaning map" />}
      </dialog>
    </article>
  );
}
type Room = { id: number; name: string };
type Action = {
  title: string;
  domain: string;
  name: string;
  id: string;
  data: Record<string, unknown>;
  map?: string;
};
export default function Vacuum() {
  const { write } = useSession(),
    v = useEntity(vacuum),
    battery = useMetric("battery_level"),
    err = useMetric("error"),
    task = useMetric("status");
  const [chosen, choose] = useState<number[]>([]),
    [passes, setPasses] = useState(1),
    [msg, tell] = useState(""),
    [busy, wait] = useState(false);
  const [action, prepare] = useState<Action | null>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const state = v?.state || "unknown",
    ready = write && available(state) && !busy,
    cleaning = state === "cleaning",
    paused = state === "paused";
  const idle = ready && ["docked", "idle"].includes(state);
  const maps = v?.attributes.rooms || {},
    key =
      v?.attributes.selected_map ||
      (Object.keys(maps).length === 1 ? Object.keys(maps)[0] : "");
  const rooms: Room[] = Array.isArray(maps[key])
    ? maps[key].filter((x: Room) => Number.isInteger(x.id) && x.id > 0)
    : [];
  const selected = rooms.filter((x) => chosen.includes(x.id));
  const signature = JSON.stringify([key, rooms.map((x) => [x.id, x.name])]);
  useEffect(() => {
    choose([]);
    prepare(null);
    dialog.current?.close();
  }, [signature]);
  useEffect(() => {
    if (action) dialog.current?.showModal();
  }, [action]);
  async function send(a: Action) {
    if (!ready || (a.map && a.map !== signature)) return;
    wait(true);
    tell("Sending…");
    try {
      await service(a.domain, a.name, a.id, a.data);
      tell("Sent · " + a.title);
      if (a.map) choose([]);
    } catch {
      tell(
        "Command not accepted. Check the connection, permissions and robot status.",
      );
    } finally {
      wait(false);
    }
  }
  const command = (title: string, name: string): Action => ({
    domain: "vacuum",
    name,
    id: vacuum,
    data: {},
    title,
  });
  function start() {
    if (!selected.length) {
      prepare(command("Clean the whole home", "start"));
      return;
    }
    prepare({
      title:
        "Clean " +
        selected.map((x) => x.name).join(", ") +
        " · " +
        passes +
        "×",
      domain: "dreame_vacuum",
      name: "vacuum_clean_segment",
      data: { segments: selected.map((x) => x.id), repeats: passes },
      id: vacuum,
      map: signature,
    });
  }
  function option(id: string, label: string, entity: typeof v) {
    const opts: string[] = entity?.attributes.options || [];
    if (!opts.length) return null;
    return (
      <label>
        {label}
        <select
          disabled={!idle || !available(entity?.state)}
          value={entity?.state || ""}
          onChange={(e) =>
            send({
              title: label + " · " + pretty(e.target.value),
              domain: "select",
              name: "select_option",
              id,
              data: { option: e.target.value },
            })
          }
        >
          {!opts.includes(entity?.state || "") && (
            <option value="">Unavailable</option>
          )}
          {opts.map((x) => (
            <option value={x} key={x}>
              {pretty(x)}
            </option>
          ))}
        </select>
      </label>
    );
  }
  const { mode, suction, water } = settings.robot;
  const m = useEntity(mode),
    s = useEntity(suction),
    w = useEntity(water);
  return (
    <div className="botPage">
      <MapView />
      <article className="panel botControls">
        <div className="line">
          <h2>
            <Bot /> Robot vacuum
          </h2>
          <span className="badge">
            <BatteryCharging size={17} />{" "}
            {available(battery?.state) ? battery?.state + "%" : "—"}
          </span>
        </div>
        <strong>{pretty(state)}</strong>
        <small>{available(task?.state) ? pretty(task?.state) : ""}</small>
        {available(err?.state) &&
          !["no_error", "none", "0"].includes(err!.state) && (
            <p role="alert">{pretty(err!.state)}</p>
          )}
        <div className="botActions">
          {cleaning ? (
            <button
              className="accent"
              disabled={!ready}
              onClick={() => send(command("Pause", "pause"))}
            >
              <Pause />
              Pause
            </button>
          ) : paused ? (
            <button
              disabled={!ready}
              className="accent"
              onClick={() => send(command("Resume", "start"))}
            >
              <Play />
              Resume
            </button>
          ) : (
            <button disabled={!idle} className="accent" onClick={start}>
              <Play />
              {selected.length ? "Clean selected" : "Start clean"}
            </button>
          )}
          <button
            disabled={!ready || state === "docked" || state === "returning"}
            onClick={() => send(command("Return to dock", "return_to_base"))}
          >
            <House />
            Dock
          </button>
          <button
            disabled={
              !ready || !["cleaning", "paused", "returning"].includes(state)
            }
            onClick={() => send(command("Stop", "stop"))}
          >
            <Square />
            Stop
          </button>
          <button
            disabled={!ready}
            onClick={() => send(command("Locate", "locate"))}
          >
            <LocateFixed />
            Locate
          </button>
        </div>
        <small role="status">
          {msg ||
            (!ready
              ? "Waiting for robot connection"
              : "Locate plays a sound on the robot.")}
        </small>
        <h3>Cleaning area</h3>
        <div className="botRooms">
          <button
            disabled={!idle}
            aria-pressed={!selected.length}
            onClick={() => choose([])}
          >
            Whole home
          </button>
          {rooms.map((r) => (
            <button
              disabled={!idle}
              key={r.id}
              aria-pressed={chosen.includes(r.id)}
              onClick={() =>
                choose(
                  chosen.includes(r.id)
                    ? chosen.filter((x) => x !== r.id)
                    : [...chosen, r.id],
                )
              }
            >
              {chosen.includes(r.id) && <Check size={15} />}
              {r.name}
            </button>
          ))}
        </div>
        <div className="botOptions">
          {!!selected.length && (
            <label>
              Passes
              <select
                value={passes}
                onChange={(e) => setPasses(+e.target.value)}
              >
                {[1, 2, 3].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
          )}
          {option(mode, "Mode", m)}
          {option(suction, "Suction", s)}
          {option(water, "Water level", w)}
        </div>
      </article>
      <article className="panel">
        <h2>Cleaning report</h2>
        <div className="botStats">
          <Metric id="current_room" title="Room" />
          <Metric id="cleaning_progress" title="Progress" />
          <Metric id="cleaning_time" title="Cleaning time" />
          <Metric id="cleaned_area" title="Area" />
        </div>
      </article>
      <article className="panel">
        <h2>Maintenance remaining</h2>
        <div className="botStats">
          <Metric id="main_brush_left" title="Main brush" />
          <Metric id="side_brush_left" title="Side brush" />
          <Metric id="filter_left" title="Filter" />
          <Metric id="mop_pad_left" title="Mop pad" />
        </div>
      </article>
      <dialog ref={dialog} onCancel={() => prepare(null)}>
        <h2>Start cleaning?</h2>
        <p>{action?.title}</p>
        <div className="wrap">
          <button
            onClick={() => {
              dialog.current?.close();
              prepare(null);
            }}
          >
            Cancel
          </button>
          <button
            className="accent"
            disabled={!idle}
            onClick={() => {
              if (action) void send(action);
              dialog.current?.close();
              prepare(null);
            }}
          >
            Confirm clean
          </button>
        </div>
      </dialog>
    </div>
  );
}
