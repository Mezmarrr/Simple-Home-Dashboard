import { useSyncExternalStore } from "react";
import {
  createConnection,
  getAuth,
  subscribeEntities,
  type Auth,
  type Connection,
  type HassEntityStates,
} from "home-assistant-js-websocket";
type Status = "Connecting" | "Disconnected" | "Offline" | "Live" | "Sign in";
type Session = {
  status: Status;
  user: string;
  write: boolean;
  cameras: string[];
};
let session: Session = {
  status: "Connecting",
  user: "",
  write: false,
  cameras: [],
};
let states: HassEntityStates = {},
  socket: Connection | undefined,
  auth: Auth | undefined;
const subs = new Map<string, Set<() => void>>();
function subscribe(key: string, fn: () => void) {
  let set = subs.get(key);
  if (!set) subs.set(key, (set = new Set()));
  set.add(fn);
  return () => {
    set.delete(fn);
    if (!set.size) subs.delete(key);
  };
}
function emit(key: string) {
  subs.get(key)?.forEach((f) => f());
}
function change(next: Partial<Session>) {
  session = { ...session, ...next };
  emit("@");
}
export function useSession() {
  return useSyncExternalStore(
    (fn) => subscribe("@", fn),
    () => session,
  );
}
export function useEntity(id: string) {
  return useSyncExternalStore(
    (fn) => subscribe(id, fn),
    () => states[id],
  );
}
export const current = () => states;
export const enabled = () => session.write && session.status === "Live";
export const controls = (v: boolean) =>
  change({ write: v && session.status === "Live" });
export const connection = () => socket;
export const getToken = async () => {
  if (!auth || session.status !== "Live") throw Error("Disconnected");
  if (auth.expired) await auth.refreshAccessToken();
  return auth.accessToken;
};
export async function request<T>(msg: {
  type: string;
  [k: string]: unknown;
}): Promise<T> {
  if (!socket?.connected || session.status !== "Live")
    throw Error("Disconnected");
  return socket.sendMessagePromise<T>(msg);
}
export function service(
  domain: string,
  name: string,
  entity_id: string | string[],
  data: Record<string, unknown> = {},
) {
  if (!enabled()) return Promise.reject(Error("Controls locked"));
  return request({
    type: "call_service",
    domain,
    service: name,
    service_data: { entity_id, ...data },
  });
}
import { settings } from "./settings";
export const ids = settings.lights;
export const rooms = settings.groups;
export const down = ids.slice(0, settings.indoorCount);
export const { power, solar, weather, mapId } = settings;
export const available = (s?: string) =>
  !!s && !["unknown", "unavailable", "none"].includes(s);
export const asNumber = (s?: string) =>
  available(s) && Number.isFinite(Number(s)) ? Number(s) : null;
function receive(next: HassEntityStates) {
  const old = states;
  states = next;
  for (const key of subs.keys())
    if (key !== "@" && old[key] !== next[key]) emit(key);
  if (
    session.status !== "Live" &&
    socket?.connected &&
    Object.keys(next).length
  ) {
    change({ status: "Live" });
    change({
      cameras: settings.cameras.filter(
        (x) => x.startsWith("camera.") && !!states[x],
      ),
    });
  }
}
function offline() {
  change({ status: "Offline", write: false, cameras: [] });
  receive({});
}
export async function start(signIn = false) {
  try {
    let embedded:
      | { connection: Connection; auth: Auth; user: { id: string } }
      | undefined;
    if (parent !== window) {
      for (let i = 0; i < 20; i++) {
        embedded = (
          parent.document.querySelector("home-assistant") as
            | (HTMLElement & {
                hass?: {
                  connection: Connection;
                  auth: Auth;
                  user: { id: string };
                };
              })
            | null
        )?.hass;
        if (embedded?.connection) break;
        await new Promise((r) => setTimeout(r, 150));
      }
    }
    if (embedded?.connection) {
      socket = embedded.connection;
      auth = embedded.auth;
      change({ user: embedded.user.id });
    } else {
      if (!signIn && !new URLSearchParams(location.search).has("auth_callback"))
        return change({ status: "Sign in" });
      auth = await getAuth({
        hassUrl: location.origin,
        limitHassInstance: true,
        redirectUrl: location.origin + location.pathname,
      });
      history.replaceState(null, "", location.pathname);
      socket = await createConnection({ auth });
      const user = await socket.sendMessagePromise<{ id: string }>({
        type: "auth/current_user",
      });
      change({ user: user.id });
    }
    const c = socket;
    c.addEventListener("disconnected", offline);
    c.addEventListener("reconnect-error", offline);
    const unsubscribe = subscribeEntities(c, receive);
    window.addEventListener(
      "pagehide",
      () => {
        unsubscribe();
        c.removeEventListener("disconnected", offline);
        c.removeEventListener("reconnect-error", offline);
        if (!embedded) c.close();
      },
      { once: true },
    );
    window.addEventListener("pageshow", (event) => {
      if (event.persisted) location.reload();
    });
  } catch {
    change({ status: "Disconnected", write: false });
  }
}
export function subscribeLights(fn: () => void) {
  const off = ids.map((id) => subscribe(id, fn));
  return () => off.forEach((f) => f());
}
