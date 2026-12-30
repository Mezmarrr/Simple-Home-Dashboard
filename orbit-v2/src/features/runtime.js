import {
  connection,
  current,
  enabled,
  getToken,
  request,
  subscribe,
  useSession,
} from "../ha";
import { client } from "../queries";
import agenda from "./agenda";
import family from "./family";
import contents from "./contents";
import garden from "./garden";
import cameras from "./cameras";

// Bind each controller to its own React subtree. No other page's events or timers survive navigation.
export function attach(root, page, planner, report) {
  const { user } = useSession.getState();
  const clean = new Set(),
    timers = new Set(),
    events = new AbortController();
  let active = true;
  const id = page === "Family" ? "calendar" : page.toLowerCase();
  const hooks = {
    onShow: [],
    onConnected: [],
    onDisconnected: [],
    onState: [],
  };
  const assertLive = () => {
    if (!active || !enabled()) throw Error("Disconnected");
  };
  const show = (name) => hooks.onShow.forEach((fn) => fn(name));
  const read = async (msg) => {
    assertLive();
    if (msg.type === "family_hub/board" && Object.keys(msg).length === 1)
      return client.fetchQuery({
        queryKey: ["family", user],
        queryFn: () => request(msg),
        staleTime: 1500,
      });
    const result = await request(msg);
    if (msg.type === "family_hub/board")
      client.setQueryData(["family", user], result);
    return result;
  };
  const bridge = {
    ...hooks,
    show,
    config: {},
    ha: {
      get on() {
        return enabled() && active;
      },
      get states() {
        return current();
      },
      url: location.origin,
    },
    getToken: () => {
      assertLive();
      return getToken();
    },
    haCall: read,
    wallIds: () => useSession.getState().cameras,
    wallSubscribe: async (msg, fn) => {
      assertLive();
      const off = await connection().subscribeMessage(fn, msg, {
        resubscribe: false,
      });
      let stopped = false;
      const close = () => {
        if (stopped) return;
        stopped = true;
        clean.delete(close);
        Promise.resolve(off()).catch(() => {});
      };
      if (!active) close();
      else clean.add(close);
      return close;
    },
    lsGet: (key) => {
      try {
        return page === "Family"
          ? JSON.parse(
              localStorage.getItem("orbit2." + user + "." + key) || "null",
            )
          : null;
      } catch {
        return null;
      }
    },
    lsSet: (key, val) => {
      if (page === "Family")
        try {
          localStorage.setItem(
            "orbit2." + user + "." + key,
            JSON.stringify(val),
          );
        } catch {}
    },
  };
  const win = {
    HouseApp: bridge,
    familyPlanner: planner,
    confirm: window.confirm.bind(window),
    matchMedia: window.matchMedia.bind(window),
    RTCPeerConnection: window.RTCPeerConnection,
  };
  const doc = {
    getElementById: root.getElementById.bind(root),
    get hidden() {
      return !active || document.hidden;
    },
    get activeElement() {
      return root.activeElement;
    },
    get fullscreenElement() {
      return root.fullscreenElement;
    },
    get fullscreenEnabled() {
      return document.fullscreenEnabled;
    },
    exitFullscreen: () => document.exitFullscreen(),
    body: root.querySelector(".surface"),
    createElement: document.createElement.bind(document),
    createTextNode: document.createTextNode.bind(document),
  };
  const clear = (n) => {
    clearTimeout(n);
    timers.delete(n);
  };
  const scope = {
    document: doc,
    window: win,
    listen: (target, type, fn, options) =>
      target.addEventListener(type, fn, { ...options, signal: events.signal }),
    setInterval: (fn, ms) => {
      const n = setInterval(fn, ms);
      timers.add(n);
      return n;
    },
    setTimeout: (fn, ms) => {
      const n = setTimeout(() => {
        timers.delete(n);
        if (active) fn();
      }, ms);
      timers.add(n);
      return n;
    },
    clearTimeout: clear,
    clearInterval: clear,
  };
  try {
    if (page === "Family") {
      agenda(scope);
      family(scope);
    }
    if (page === "Contents") {
      contents(scope);
      hooks.onConnected.forEach((f) => f());
    }
    if (page === "Garden") garden(scope);
    if (page === "Cameras") {
      cameras(scope);
      const sync = () => hooks.onState.forEach((fn) => fn("camera."));
      clean.add(useSession.subscribe(sync));
      for (const key of bridge.wallIds()) clean.add(subscribe(key, sync));
    }
    show(id);
  } catch {
    report();
  }
  return () => {
    active = false;
    events.abort();
    try {
      show("");
      win.stopFamilyFrame?.();
    } finally {
      clean.forEach((fn) => fn());
      timers.forEach(clear);
    }
  };
}
