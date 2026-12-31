import { WallBar, useWall } from "./Wall";
import { Bot, CloudSun, Monitor } from "lucide-react";
import { useProfile } from "./profile";
import { Avatar } from "./Personal";
import "./designer.css";
import { QueryClientProvider } from "@tanstack/react-query";
import { client } from "./queries";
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
  LayoutDashboard,
  House,
  CalendarDays,
  Flower2,
  Camera,
  Package,
  Wallet,
  Sun,
  AudioLines,
  Server,
  Settings2,
  Ellipsis,
  Palette,
  X,
  ArrowUpRight,
  Orbit,
} from "lucide-react";
import { start, useSession } from "./ha";
import Home, { Energy } from "./Home";
import { Go } from "./ui";
import "./style.css";
const Workspace = lazy(() => import("./Workspace"));
const Jarvis = lazy(() => import("./Jarvis"));
const Servers = lazy(() => import("./Servers"));
const pages = {
  House,
  Family: CalendarDays,
  Garden: Flower2,
  Cameras: Camera,
  Weather: CloudSun,
  Vacuum: Bot,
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
const Weather = lazy(() => import("./Weather")),
  Vacuum = lazy(() => import("./Vacuum"));
const Designer = lazy(() => import("./Designer"));
const date = (format: Intl.DateTimeFormatOptions) =>
  new Date().toLocaleString(undefined, format);
const original = "../orbit/index.html";
class Boundary extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  render() {
    return this.state.broken ? (
      <article className="panel">
        This page could not load.{" "}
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
  const { status, user } = useSession();
  const { profile, save, ready, saving, error, retry } = useProfile();
  const wall = useWall(user),
    [roomStart, roomsFirst] = useState(false);
  const primary = profile.nav.slice(0, 4);
  const [editing, edit] = useState(false),
    [problem, issue] = useState("");
  const hour = Number(date({ hour: "2-digit", hourCycle: "h23" })),
    greeting =
      hour < 12
        ? "Good morning"
        : hour < 18
          ? "Good afternoon"
          : "Good evening";
  const [page, go] = useState("House"),
    [modal, open] = useState(""),
    [theme, paint] = useState("Orbit"),
    [alert, tell] = useState("");
  useEffect(() => {
    const choose = () => {
      roomsFirst(true);
      edit(true);
    };
    window.addEventListener("orbit:rooms", choose);
    const appearance = () => open("Appearance");
    window.addEventListener("orbit:appearance", appearance);
    return () => {
      window.removeEventListener("orbit:appearance", appearance);
      window.removeEventListener("orbit:rooms", choose);
    };
  }, []);
  const dlg = useRef<HTMLDialogElement>(null);
  const [, tick] = useState(0);
  useEffect(() => {
    if (modal !== "Appearance") paint(profile.theme);
  }, [profile.theme, modal]);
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
    if (status !== "Live") {
      go("House");
      (roomsFirst(false), edit(false));
      open("");
    }
  }, [status]);
  function navigate(p: string) {
    go(p);
    open("");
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
      <div
        className="app"
        data-wall={wall.on}
        data-theme={theme}
        data-compact={profile.compact}
      >
        {wall.on && (
          <WallBar
            page={page}
            full={wall.full}
            menu={() => open("Pages")}
            exit={() => wall.change(false)}
          />
        )}
        <aside className="sidebar">
          <div className="brand">
            <Orbit />
            <span>
              Orbit <b>2.3.4</b>
            </span>
          </div>
          <nav>
            {profile.nav.map(link)}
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
                ORBIT HOME <span>2.3.4</span>
              </div>
              <div className="titleRow">
                {page === "House" && <Avatar p={profile} />}
                <h1>
                  {page === "House"
                    ? profile.name
                      ? greeting + ", " + profile.name
                      : "Home overview"
                    : page}
                </h1>
              </div>
              <small>
                {date({ weekday: "long", day: "numeric", month: "long" })} ·{" "}
                {date({ hour: "numeric", minute: "2-digit" })}
              </small>
            </div>
            <div className="actions">
              {page === "House" && (
                <button
                  className="wallStart"
                  disabled={!ready}
                  onClick={() => wall.change(true)}
                >
                  <Monitor />
                  Wall display
                </button>
              )}
              <span className={"status " + (status === "Live" ? "live" : "")}>
                {status}
              </span>
              {page === "House" && (
                <button disabled={!ready} onClick={() => edit(true)}>
                  <LayoutDashboard />
                  Design
                </button>
              )}
              <button
                disabled={!ready}
                onClick={() => {
                  issue("");
                  open("Appearance");
                }}
              >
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
                      ? "Reconnecting. Waiting for Home Assistant."
                      : "Open Orbit inside Home Assistant or sign in in this tab."}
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
          {error && (
            <p role="alert">
              Could not sync your profile.{" "}
              <button onClick={() => retry()}>Retry</button>
            </p>
          )}
          <Boundary key={page}>
            <Suspense fallback={<p>Opening {page}…</p>}>
              {page === "House" ? (
                <Home profile={profile} />
              ) : page === "Weather" ? (
                <Weather />
              ) : page === "Vacuum" ? (
                <Vacuum />
              ) : page === "Energy" ? (
                <Energy profile={profile} />
              ) : page === "Servers" ? (
                <Servers />
              ) : page === "Jarvis" ? (
                <Jarvis />
              ) : page === "Settings" ? (
                <div className="split">
                  <article className="panel">
                    <h2>Dashboard settings</h2>
                    <p>
                      Personalise your House widgets, favourites and navigation
                      across devices.
                    </p>
                    <button disabled={!ready} onClick={() => edit(true)}>
                      Design dashboard
                    </button>{" "}
                    <button
                      disabled={!ready}
                      onClick={() => {
                        issue("");
                        open("Appearance");
                      }}
                    >
                      Appearance
                    </button>{" "}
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
                <Workspace theme={theme} key={page} page={page} />
              ) : null}
            </Suspense>
          </Boundary>
        </main>
        {editing && (
          <Boundary>
            <Suspense fallback={<div className="toast">Opening designer…</div>}>
              <Designer
                roomStart={roomStart}
                key={user}
                initial={profile}
                close={() => (roomsFirst(false), edit(false))}
                saving={saving}
                save={async (p) => {
                  await save(p);
                  (roomsFirst(false), edit(false));
                  tell("Design saved");
                  setTimeout(() => tell(""), 2400);
                }}
              />
            </Suspense>
          </Boundary>
        )}
        <dialog
          ref={dlg}
          onCancel={() => {
            paint(profile.theme);
            open("");
          }}
        >
          <div className="line">
            <h2>{modal}</h2>
            <button
              aria-label="Close"
              onClick={() => {
                paint(profile.theme);
                open("");
              }}
            >
              <X />
            </button>
          </div>
          {modal === "Pages" ? (
            <div className="choices">{profile.nav.map(link)}</div>
          ) : modal === "More pages" ? (
            <div className="choices">
              {profile.nav.filter((p) => !primary.includes(p)).map(link)}
            </div>
          ) : modal === "Appearance" ? (
            <>
              <p>Save a theme for this account across devices.</p>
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
              {problem && <p role="alert">{problem}</p>}
              <button
                className="accent"
                disabled={saving}
                onClick={async () => {
                  try {
                    await save({ ...profile, theme });
                    open("");
                  } catch (e) {
                    issue(
                      e instanceof Error ? e.message : "Could not save theme.",
                    );
                  }
                }}
              >
                Use {theme}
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
createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={client}>
    <App />
  </QueryClientProvider>,
);
start();
