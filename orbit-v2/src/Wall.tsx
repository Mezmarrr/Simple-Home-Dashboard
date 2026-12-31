import { useEffect, useRef, useState } from "react";
import { CloudSun, Grid2X2, Maximize, SunMoon, X } from "lucide-react";
import { useEntity, weather, useSession } from "./ha";
import "./wall.css";

function owner() {
  try {
    if (
      window.frameElement &&
      parent.document.fullscreenElement === window.frameElement
    )
      return parent.document;
  } catch {}
  return document;
}
function fullscreen() {
  try {
    const target = document.fullscreenEnabled
      ? document.documentElement
      : window.frameElement;
    if (target?.requestFullscreen)
      void target.requestFullscreen().catch(() => {});
  } catch {}
}
export function useWall(user: string) {
  const key = user ? "orbit.wall.v1." + user : "";
  const [active, set] = useState(""),
    [full, show] = useState(false);
  const on = !!key && active === key;
  useEffect(() => {
    try {
      set(key && localStorage.getItem(key) === "yes" ? key : "");
    } catch {
      set("");
    }
  }, [key]);
  useEffect(() => {
    if (!on) return;
    const update = () => show(!!owner().fullscreenElement);
    update();
    document.addEventListener("fullscreenchange", update);
    let host: Document | undefined;
    try {
      if (parent !== window) {
        host = parent.document;
        host.addEventListener("fullscreenchange", update);
      }
    } catch {}
    return () => {
      document.removeEventListener("fullscreenchange", update);
      host?.removeEventListener("fullscreenchange", update);
    };
  }, [on]);
  function change(next: boolean) {
    if (!key) return;
    if (next) fullscreen();
    else {
      const doc = owner();
      if (
        doc.fullscreenElement &&
        (doc.fullscreenElement === document.documentElement ||
          doc.fullscreenElement === window.frameElement)
      )
        void doc.exitFullscreen?.().catch(() => {});
    }
    set(next ? key : "");
    try {
      if (next) localStorage.setItem(key, "yes");
      else localStorage.removeItem(key);
    } catch {}
    window.scrollTo(0, 0);
  }
  return { on, change, full };
}

export function WallBar({
  page,
  menu,
  exit,
  full,
}: {
  page: string;
  menu: () => void;
  exit: () => void;
  full: boolean;
}) {
  const { status } = useSession(),
    e = useEntity(weather);
  const [wake, setWake] = useState("Checking"),
    [dim, shade] = useState(false);
  const [now, clock] = useState(new Date());
  const help = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    let lock: WakeLockSentinel | undefined,
      stopped = false,
      pending = false;
    let timer = 0;
    async function acquire() {
      if (stopped || pending || document.hidden || (lock && !lock.released))
        return;
      if (!navigator.wakeLock) {
        setWake("Check sleep settings");
        return;
      }
      pending = true;
      try {
        const next = await navigator.wakeLock.request("screen");
        if (stopped || document.hidden) {
          await next.release();
          return;
        }
        lock = next;
        setWake("Screen awake");
        next.addEventListener(
          "release",
          () => {
            if (stopped || lock !== next) return;
            lock = undefined;
            setWake("Check sleep settings");
            timer = window.setTimeout(acquire, 15000);
          },
          { once: true },
        );
      } catch {
        if (!stopped) setWake("Check sleep settings");
      } finally {
        pending = false;
      }
    }
    const resume = () => {
      if (!document.hidden) {
        clock(new Date());
        void acquire();
      }
    };
    resume();
    const id = setInterval(() => {
      if (!document.hidden) clock(new Date());
    }, 5000);
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("pageshow", resume);
    window.addEventListener("focus", resume);
    return () => {
      stopped = true;
      clearInterval(id);
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("pageshow", resume);
      window.removeEventListener("focus", resume);
      void lock?.release().catch(() => {});
    };
  }, []);
  useEffect(() => {
    let timer = 0;
    function reset(event?: Event) {
      if (event?.target instanceof Element && event.target.closest(".wallDim"))
        return;
      clearTimeout(timer);
      shade(false);
      timer = window.setTimeout(() => {
        const hr = Number(
          new Date().toLocaleString("en", {
            hour: "2-digit",
            hourCycle: "h23",
          }),
        );
        if (hr >= 22 || hr < 6) shade(true);
        else reset();
      }, 120000);
    }
    reset();
    const events = [
      "pointerdown",
      "keydown",
      "wheel",
      "touchstart",
      "wall-bright",
    ];
    events.forEach((name) =>
      window.addEventListener(name, reset, { passive: true }),
    );
    return () => {
      clearTimeout(timer);
      events.forEach((name) => window.removeEventListener(name, reset));
    };
  }, []);
  const fmt = (o: Intl.DateTimeFormatOptions) =>
    now.toLocaleString("en", { ...o });
  return (
    <>
      <div className="wallBar">
        <button className="wallPages" onClick={menu} aria-label="Pages">
          <Grid2X2 />
          {page}
        </button>
        <div className="wallClock">
          <b>{fmt({ hour: "numeric", minute: "2-digit" })}</b>
          <small>
            {fmt({ weekday: "short", day: "numeric", month: "short" })}
          </small>
        </div>
        {status === "Live" && e?.attributes.temperature != null && (
          <div className="wallWeather">
            <CloudSun />
            {e.attributes.temperature}
            {e.attributes.temperature_unit || "°C"}
            <small>{e.state.replaceAll("-", " ")}</small>
          </div>
        )}
        <span className={"status " + (status === "Live" ? "live" : "")}>
          {status}
        </span>
        <button
          className="wallSleep"
          title={wake}
          aria-label={wake}
          onClick={() => help.current?.showModal()}
        >
          <SunMoon />
          <span>{wake}</span>
        </button>
        {!full && (
          <button
            aria-label="Full screen"
            title="Full screen"
            onClick={fullscreen}
          >
            <Maximize />
          </button>
        )}
        <button
          onClick={exit}
          className="wallExit"
          aria-label="Exit wall display"
        >
          <X />
          Exit
        </button>
      </div>
      <dialog ref={help}>
        <h2>Wall display</h2>
        <p>
          {wake === "Screen awake"
            ? "Orbit is keeping this screen awake while visible."
            : "This browser has not granted a screen wake lock. Enable Keep screen on in the Home Assistant Android Companion App settings, or set this device to stay awake while plugged in."}
        </p>
        <p>
          Wall mode is saved on this device. After a reload, tap Full screen if
          needed. From 10 pm to 6 am, the display dims after two minutes of
          inactivity. Tap to brighten it.
        </p>
        <button className="accent" onClick={() => help.current?.close()}>
          Done
        </button>
      </dialog>
      {dim && (
        <button
          className="wallDim"
          aria-label="Brighten screen"
          onClick={() => {
            shade(false);
            window.dispatchEvent(new Event("wall-bright"));
          }}
        />
      )}
    </>
  );
}
