import { settings } from "./settings";
import { lazy, useEffect, useState } from "react";
import { request, useSession, useEntity } from "./ha";
import { Agenda } from "./Jarvis";
import { Camera, ArrowUpRight } from "lucide-react";
const Tools = lazy(() => import("./Tools"));
type Item = {
  name: string;
  person?: string;
  done?: boolean;
  qty?: string;
  wend?: string;
  brand?: string;
  model?: string;
  finish?: string;
  start?: string;
  place?: string;
  crop?: number;
};
type Data = {
  data?: { chores: Item[]; shopping: Item[]; meals: Record<string, string> };
  plants?: Item[];
  saved?: number[];
  value?: { items?: Item[]; url?: string };
};
function Records({ title, items }: { title: string; items: Item[] }) {
  return (
    <article className="panel">
      <div className="line">
        <h2>{title}</h2>
        <span className="badge">{items.length}</span>
      </div>
      {items.length ? (
        items.map((x, i) => (
          <div className="record" key={i}>
            <span>{x.name}</span>
            <small>
              {[
                x.person,
                x.qty,
                x.brand,
                x.model,
                x.wend && "Warranty to " + x.wend,
              ]
                .filter(Boolean)
                .join(" · ")}
            </small>
          </div>
        ))
      ) : (
        <p>Nothing listed.</p>
      )}
    </article>
  );
}
function Feed({ id }: { id: string }) {
  const state = useEntity(id),
    [image, set] = useState(""),
    [error, fail] = useState(false);
  async function still() {
    try {
      fail(false);
      const result = await request<{ path: string }>({
        type: "auth/sign_path",
        path: "/api/camera_proxy/" + id,
        expires: 45,
      });
      if (new URL(result.path, location.origin).origin === location.origin)
        set(result.path);
    } catch {
      fail(true);
    }
  }
  return (
    <article className="panel">
      <h2>
        <Camera />
        {state?.attributes.friendly_name || id}
      </h2>
      <p>{state?.state}</p>
      {image && (
        <img
          className="still"
          src={image}
          alt="Camera snapshot"
          onError={() => fail(true)}
        />
      )}
      <button onClick={still}>
        {image ? "Update snapshot" : "Show snapshot"}
      </button>
      {error && <p>Snapshot unavailable</p>}
    </article>
  );
}
function Budget({ url }: { url?: string }) {
  const [open, set] = useState(false);
  let dest;
  try {
    const u = new URL(url || "");
    if (/^https?:$/.test(u.protocol) && !u.username && !u.password)
      dest = u.origin;
  } catch {}
  return (
    <article className="panel">
      <h2>Household budget</h2>
      <p>
        The budget uses its own private sign-in. No financial information is
        copied into this preview.
      </p>
      {dest ? (
        <>
          <a href={dest} target="_blank" rel="noreferrer">
            Open budget ↗
          </a>{" "}
          <button onClick={() => set(!open)}>
            {open ? "Close" : "Show here"}
          </button>
          {open && (
            <iframe title="Budget" className="tools" src={dest + "/?embed=1"} />
          )}
        </>
      ) : (
        <p>Check the budget address in settings.</p>
      )}
    </article>
  );
}
export default function Workspace({ page }: { page: string }) {
  const { write, cameras } = useSession(),
    [tools, setTools] = useState(false),
    [data, set] = useState<Data>(),
    [error, fail] = useState(false),
    [filter, search] = useState("");
  useEffect(() => {
    if (page === "Budget") {
      set({ value: { url: settings.budget } });
      return;
    }
    if (page === "Cameras" || tools) return;
    let alive = true,
      busy = false;
    async function refresh() {
      if (document.hidden || busy) return;
      busy = true;
      try {
        const d = await request<Data>(
          page === "Family"
            ? { type: "family_hub/board" }
            : { type: "frontend/get_user_data", key: "orbit_inventory" },
        );
        if (alive) {
          set(d);
          fail(false);
        }
      } catch {
        if (alive) fail(true);
      } finally {
        busy = false;
      }
    }
    refresh();
    const timer = setInterval(refresh, 30000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      alive = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [page, tools, write]);
  useEffect(() => {
    if (!write) setTools(false);
  }, [write]);
  const board = data?.data;
  return (
    <>
      {page === "Contents" && (
        <div className="line toolsBar">
          <small>
            {write
              ? "Original tools use live data. Finish edits before leaving."
              : "Read-only preview · unlock controls to use the original tools."}
          </small>
          <button disabled={!write} onClick={() => setTools(!tools)}>
            {tools
              ? "Return to overview"
              : "Open " + page.toLowerCase() + " tools"}
            <ArrowUpRight />
          </button>
        </div>
      )}
      {tools && write ? (
        <Tools page={page} />
      ) : page === "Cameras" ? (
        <div className="split">
          {cameras.length ? (
            cameras.map((id) => <Feed id={id} key={id} />)
          ) : (
            <p>No cameras mapped for this account.</p>
          )}
        </div>
      ) : error ? (
        <p>
          Could not refresh this page. Check the Home Assistant integration.
        </p>
      ) : !data ? (
        <p>Loading…</p>
      ) : page === "Family" && board ? (
        <div className="split">
          <Agenda />
          <Records
            title="Open chores"
            items={board.chores.filter((x) => !x.done)}
          />
          <Records
            title="Shopping"
            items={board.shopping.filter((x) => !x.done)}
          />
          <Records
            title="Meals"
            items={Object.entries(board.meals)
              .filter(
                ([k, v]) =>
                  typeof v === "string" &&
                  /^\d{4}-\d{2}-\d{2}\|/.test(k) &&
                  k.slice(0, 10) >= new Date().toLocaleDateString("sv-SE", {}),
              )
              .sort()
              .slice(0, 12)
              .map(([key, name]) => ({
                name,
                person: key.replace("|", " · "),
              }))}
          />
        </div>
      ) : page === "Budget" ? (
        <Budget url={data.value?.url} />
      ) : (
        <>
          <input
            placeholder="Find an item"
            aria-label="Filter inventory"
            value={filter}
            onChange={(e) => search(e.target.value)}
          />
          <Records
            title="Inventory"
            items={(data.value?.items || []).filter((x) =>
              [x.name, x.brand, x.model]
                .join(" ")
                .toLowerCase()
                .includes(filter.toLowerCase()),
            )}
          />
        </>
      )}
    </>
  );
}
