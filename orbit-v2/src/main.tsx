import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  Component,
  type ReactNode,
} from "react";
import { createRoot } from "react-dom/client";
import {
  House,
  CalendarDays,
  Camera,
  Package,
  Wallet,
  Sun,
  AudioLines,
  Server,
  Settings2,
  Ellipsis,
  LockKeyhole,
  LockKeyholeOpen,
  Palette,
  X,
  ArrowUpRight,
  Orbit,
} from "lucide-react";
import { start, controls, useSession } from "./ha";
import Home, { Energy } from "./Home";
import { Go } from "./ui";
import "./style.css";
const Workspace = lazy(() => import("./Workspace"));
const Jarvis = lazy(() => import("./Jarvis"));
const Servers = lazy(() => import("./Servers"));
const pages = {
  House,
  Family: CalendarDays,
  Cameras: Camera,
  Contents: Package,
  Budget: Wallet,
  Energy: Sun,
  Jarvis: AudioLines,
  Servers: Server,
  Settings: Settings2,
};
const themes = ["Orbit", "Pearl", "Dune", "Ember", "Reef", "Iris"];
const labels = [
  "Midnight · classic rail",
  "Porcelain · compact rail",
  "Cocoa · top navigation",
  "Copper · wide house",
  "Lagoon · instruments",
  "Twilight · tiles first",
];
const primary = ["House", "Family", "Cameras", "Jarvis"];
const date = (format: Intl.DateTimeFormatOptions) =>
  new Date().toLocaleString("en", { ...format });
const original = "../orbit/index.html";
class Boundary extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  render() {
    return this.state.broken ? (
      <article className="panel">
        This preview page could not load.{" "}
        <a href={original} target="_top">
          Open the original dashboard
        </a>
      </article>
    ) : (
      this.props.children
    );
  }
}
function App() {
  const { status, user, write } = useSession();
  const [page, go] = useState("House"),
    [modal, open] = useState(""),
    [theme, paint] = useState("Orbit"),
    [saved, setSaved] = useState("Orbit"),
    [alert, tell] = useState("");
  const dlg = useRef<HTMLDialogElement>(null);
  const [, tick] = useState(0);
  const key = "orbit2.look." + user;
  useEffect(() => {
    if (user) {
      try {
        const pref =
          localStorage.getItem(key) ||
          localStorage.getItem("orbit.look." + user) ||
          "orbit";
        const t =
          themes.find((x) => x.toLowerCase() === pref.toLowerCase()) || "Orbit";
        setSaved(t);
        paint(t);
      } catch {}
    }
  }, [key, user]);
  useEffect(() => {
    let timer = 0;
    const show = (e: Event) => {
      tell((e as CustomEvent).detail);
      clearTimeout(timer);
      timer = window.setTimeout(() => tell(""), 3600);
    };
    addEventListener("orbit:notice", show);
    const id = setInterval(() => tick((n) => n + 1), 30000);
    return () => {
      clearInterval(id);
      clearTimeout(timer);
      removeEventListener("orbit:notice", show);
    };
  }, []);
  useEffect(() => {
    if (modal) dlg.current?.showModal();
    else dlg.current?.close();
  }, [modal]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page]);
  useEffect(() => {
    if (status !== "Live") go("House");
  }, [status]);
  function navigate(p: string) {
    go(p);
    open("");
  }
  function lock() {
    if (write) controls(false);
    else open("Live controls");
  }
  const link = (name: string) => {
    const Icon = pages[name as keyof typeof pages];
    return (
      <button
        className={
          "navItem " + (primary.includes(name) ? "primary" : "secondary")
        }
        key={name}
        aria-current={name === page ? "page" : undefined}
        onClick={() => navigate(name)}
      >
        <Icon />
        <span>{name}</span>
      </button>
    );
  };
  return (
    <Go.Provider value={navigate}>
      <div className="app" data-theme={theme}>
        <aside className="sidebar">
          <div className="brand">
            <Orbit />
            <span>
              Orbit <b>2.0</b>
            </span>
          </div>
          <nav>
            {Object.keys(pages).map(link)}
            <button
              className="more navItem"
              aria-current={!primary.includes(page) ? "page" : undefined}
              onClick={() => open("More pages")}
            >
              <Ellipsis />
              More
            </button>
          </nav>
          <a className="back" href={original} target="_top">
            <ArrowUpRight />
            Original dashboard
          </a>
        </aside>
        <main>
          <header>
            <div>
              <div className="eyebrow">
                ORBIT HOME <span>PREVIEW</span>
              </div>
              <h1>{page === "House" ? "Home overview" : page}</h1>
              <small>
                {date({ weekday: "long", day: "numeric", month: "long" })} ·{" "}
                {date({ hour: "numeric", minute: "2-digit" })}
              </small>
            </div>
            <div className="actions">
              <span className={"status " + (status === "Live" ? "live" : "")}>
                {status}
              </span>
              <button disabled={status !== "Live"} onClick={lock}>
                {write ? <LockKeyholeOpen /> : <LockKeyhole />}
                {write ? "Controls on" : "Read only"}
              </button>
              <button onClick={() => open("Appearance")}>
                <Palette />
                {theme}
              </button>
            </div>
          </header>
          {status !== "Live" && (
            <article className="panel connection">
              <h2>
                {status === "Connecting"
                  ? "Connecting to Home Assistant…"
                  : "Home Assistant connection"}
              </h2>
              {status !== "Connecting" && (
                <>
                  <p>
                    {status === "Offline"
                      ? "Reconnecting. Controls are locked."
                      : "Open the preview inside Home Assistant or sign in in this tab."}
                  </p>
                  {parent === window && status !== "Offline" && (
                    <button className="accent" onClick={() => start(true)}>
                      Sign in with Home Assistant
                    </button>
                  )}{" "}
                  <a href={original} target="_top">
                    Original dashboard
                  </a>
                </>
              )}
            </article>
          )}
          <Boundary key={page}>
            <Suspense fallback={<p>Opening {page}…</p>}>
              {page === "House" ? (
                <Home />
              ) : page === "Energy" ? (
                <Energy />
              ) : page === "Servers" ? (
                <Servers />
              ) : page === "Jarvis" ? (
                <Jarvis />
              ) : page === "Settings" ? (
                <div className="split">
                  <article className="panel">
                    <h2>Preview settings</h2>
                    <p>
                      Themes save separately for this version. Changes to shared
                      data and devices are real when controls are on.
                    </p>
                    <button onClick={() => open("Appearance")}>
                      Appearance
                    </button>{" "}
                    <button disabled={status !== "Live"} onClick={lock}>
                      {write ? "Lock controls" : "Enable controls"}
                    </button>
                  </article>
                  <article className="panel">
                    <h2>Original dashboard</h2>
                    <p>
                      Keep using the original for floor plan editing and
                      integration settings.
                    </p>
                    <a href={original} target="_top">
                      Open original dashboard ↗
                    </a>
                  </article>
                </div>
              ) : status === "Live" ? (
                <Workspace key={page} page={page} />
              ) : null}
            </Suspense>
          </Boundary>
        </main>
        <dialog
          ref={dlg}
          onCancel={() => {
            paint(saved);
            open("");
          }}
        >
          <div className="line">
            <h2>{modal}</h2>
            <button
              aria-label="Close"
              onClick={() => {
                paint(saved);
                open("");
              }}
            >
              <X />
            </button>
          </div>
          {modal === "More pages" ? (
            <div className="choices">
              {Object.keys(pages)
                .filter((p) => !primary.includes(p))
                .map(link)}
            </div>
          ) : modal === "Appearance" ? (
            <>
              <p>Preview a layout. Your original dashboard stays unchanged.</p>
              <div className="choices">
                {themes.map((t, i) => (
                  <button
                    key={t}
                    data-theme={t}
                    aria-pressed={theme === t}
                    onClick={() => paint(t)}
                  >
                    <i />
                    <b>{t}</b>
                    <small>{labels[i]}</small>
                  </button>
                ))}
              </div>
              <button
                className="accent"
                onClick={() => {
                  try {
                    if (user) localStorage.setItem(key, theme);
                  } catch {
                    tell("Storage unavailable");
                  }
                  setSaved(theme);
                  open("");
                }}
              >
                Use {theme}
              </button>
            </>
          ) : modal === "Live controls" ? (
            <>
              <p>
                This enables device actions, Jarvis requests and shared edits on
                the live household system for this session. Reload or lock to
                return to read-only mode.
              </p>
              <button
                className="accent"
                onClick={() => {
                  controls(true);
                  open("");
                }}
              >
                Enable live controls
              </button>
            </>
          ) : null}
        </dialog>
        {alert && (
          <div className="toast" role="status">
            {alert}
          </div>
        )}
      </div>
    </Go.Provider>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
start();
