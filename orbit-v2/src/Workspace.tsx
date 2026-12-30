import { lazy, useState } from "react";
import { settings } from "./settings";
const Tools = lazy(() => import("./Tools"));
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
        copied into Orbit.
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
        <p>Check the budget address in your settings.</p>
      )}
    </article>
  );
}
export default function Workspace({ page }: { page: string }) {
  return page === "Budget" ? (
    <Budget url={settings.budget} />
  ) : (
    <Tools page={page} />
  );
}
