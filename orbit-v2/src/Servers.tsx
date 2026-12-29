import { settings } from "./settings";
import { useState } from "react";
import { useEntity, available } from "./ha";
type Container = { name: string; state: string; health: string };
const issue = (c: Container) =>
  c.state !== "running" || ["unhealthy", "starting"].includes(c.health);
export default function Servers() {
  const state = useEntity(settings.server),
    a = state?.attributes || {};
  const age = Date.now() / 1000 - Number(a.received);
  const fresh = available(state?.state) && age >= -60 && age < 180;
  const valid =
    fresh && String(a.docker_ok) === "true" && Array.isArray(a.containers);
  const list: Container[] = valid ? a.containers : [],
    j = fresh ? a.jellyfin : null;
  const [filter, set] = useState(""),
    [issues, only] = useState(false);
  return (
    <>
      <div className="split">
        <article className="panel">
          <div className="line">
            <h2>Server status</h2>
            <span className="badge">
              {fresh
                ? "Updated " + Math.floor(Math.max(0, age)) + "s ago"
                : "Stale or unavailable"}
            </span>
          </div>
          {fresh && (
            <>
              {[
                ["CPU", a.cpu_pct],
                ["Memory", a.ram_pct],
              ].map(([name, n]) => (
                <p key={name}>
                  {name} · {n ?? "—"}% <progress max="100" value={n} />
                </p>
              ))}
            </>
          )}
        </article>
        <article className="panel">
          <div className="line">
            <h2>Jellyfin</h2>
            <span className="badge">{j?.status || "Unavailable"}</span>
          </div>
          {j && (
            <>
              <p>
                {j.movies ?? "—"} movies · {j.series ?? "—"} series ·{" "}
                {j.episodes ?? "—"} episodes
              </p>
              {j.sessions?.map(
                (s: { title: string; paused: boolean }, i: number) => (
                  <p key={i}>
                    {s.paused ? "Paused" : "Playing"} · {s.title}
                  </p>
                ),
              )}
            </>
          )}
        </article>
      </div>
      <article className="panel spaced">
        <h2>Containers</h2>
        {!valid ? (
          <p>No current Docker report.</p>
        ) : (
          <>
            <p>
              {list.filter((c) => c.state === "running").length} of{" "}
              {list.length} running · {list.filter(issue).length} need attention
            </p>
            <div className="line">
              <input
                placeholder="Filter services"
                aria-label="Filter services"
                value={filter}
                onChange={(e) => set(e.target.value)}
              />
              <button aria-pressed={issues} onClick={() => only(!issues)}>
                Issues only
              </button>
            </div>
            {list
              .filter(
                (c) =>
                  (!issues || issue(c)) &&
                  c.name.toLowerCase().includes(filter.toLowerCase()),
              )
              .map((c) => (
                <div className="record" key={c.name}>
                  <b>{c.name}</b>
                  <span className={issue(c) ? "warning" : "live"}>
                    {c.state} {c.health}
                  </span>
                </div>
              ))}
          </>
        )}
      </article>
    </>
  );
}
