// Load only the selected v1 tool in its own document. No v1 bootstrap, auth or second socket.
import { useEffect, useRef, useState } from "react";
import {
  connection,
  current,
  enabled,
  getToken,
  request,
  useSession,
} from "./ha";
const tools: Record<string, [string, string[], string[]]> = {
  Contents: ["contents", ["contents.js"], []],
};
type Message = { type: string; [key: string]: unknown };
export default function Tools({ page }: { page: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const { cameras } = useSession();
  const [problem, fail] = useState(false);
  useEffect(() => {
    const el = frame.current!,
      win = el.contentWindow!,
      doc = el.contentDocument!;
    const [id, scripts, styles] = tools[page],
      base = new URL("../orbit/", location.href);
    let alive = true;
    const cleanup = new Set<() => void>(),
      hooks = {
        onShow: [] as ((v: string) => void)[],
        onConnected: [] as (() => void)[],
        onDisconnected: [] as (() => void)[],
        onState: [],
      };
    const show = (name: string) => {
      if (name === id) hooks.onShow.forEach((fn) => fn(name));
    };
    const check = () => {
      if (!enabled() || !alive) throw Error("Tools locked");
    };
    async function mount() {
      check();
      const response = await fetch(new URL("index.html", base), {
        cache: "no-store",
      });
      if (!response.ok) throw Error();
      const markup = await response.text();
      check();
      const tpl = doc.createElement("template");
      tpl.innerHTML = markup;
      const main = doc.createElement("main");
      doc.body.innerHTML =
        '<nav hidden><button data-view="calendar"></button></nav>';
      doc.body.append(main);
      for (const name of [id, "itemDlg"]) {
        const part = tpl.content.querySelector<HTMLElement>("#" + name);
        if (!part) throw Error("Missing view");
        part.querySelectorAll("script").forEach((n) => n.remove());
        main.append(part);
      }
      for (const file of ["style.css", "orbit.css", ...styles]) {
        const link = doc.createElement("link");
        link.rel = "stylesheet";
        link.href = new URL(file, base).href;
        doc.head.append(link);
      }
      const style = doc.createElement("style");
      style.textContent =
        "html body,html body main{margin:0;padding:0;width:100%;max-width:none}body>nav{display:none!important}";
      doc.head.append(style);
      Object.assign(win, {
        HouseApp: {
          ...hooks,
          show,
          config: {},
          ha: {
            get on() {
              return enabled() && alive;
            },
            get states() {
              return current();
            },
            url: location.origin,
          },
          getToken: () => {
            check();
            return getToken();
          },
          wallIds: () => cameras,
          wallSubscribe: async (msg: Message, cb: (v: unknown) => void) => {
            check();
            const off = await connection()!.subscribeMessage(cb, msg, {
              resubscribe: false,
            });
            const close = () => {
              cleanup.delete(close);
              off().catch(() => {});
            };
            if (!alive) close();
            else cleanup.add(close);
            return close;
          },
          lsGet: () => null,
          lsSet: () => {},
          haCall: async (msg: Message) => {
            check();
            return request(msg);
          },
        },
      });
      for (const file of scripts) {
        check();
        await new Promise<void>((ok, no) => {
          const s = doc.createElement("script");
          s.src = new URL(file, base).href;
          s.onload = () => ok();
          s.onerror = no;
          doc.body.append(s);
        });
      }
      check();
      doc.getElementById(id)!.hidden = false;
      hooks.onConnected.forEach((fn) => fn());
      show(id);
    }
    win.onerror = () => {
      if (alive) fail(true);
    };
    mount().catch(() => {
      if (alive) fail(true);
    });
    return () => {
      alive = false;
      cleanup.forEach((f) => f());
      win.onerror = null;
    };
  }, [page, cameras]);
  return problem ? (
    <p>
      The original tool could not load.{" "}
      <a target="_top" href="../orbit/index.html">
        Open version 1
      </a>
    </p>
  ) : (
    <iframe
      title={page + " tools"}
      className="tools"
      ref={frame}
      allowFullScreen
    />
  );
}
