import { lazy, useState, useEffect, useRef } from "react";
import { settings } from "./settings";
const Tools = lazy(() => import("./Tools"));
function Budget({ url, theme }: { url?: string; theme: string }) {
  const [open, set] = useState(false);
  let dest: string | undefined;
  try {
    const u = new URL(url || "");
    if (/^https?:$/.test(u.protocol) && !u.username && !u.password)
      dest = u.origin;
  } catch {}
  const frame = useRef<HTMLIFrameElement>(null);
  const initialTheme = useRef(theme);
  const sync = () => {
    if (dest)
      frame.current?.contentWindow?.postMessage(
        { type: "orbit:theme", theme },
        dest,
      );
  };
  useEffect(sync, [theme, open, dest]);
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
            <iframe
              ref={frame}
              onLoad={sync}
              title="Budget"
              className="tools"
              src={
                dest +
                "/?embed=1&orbitTheme=" +
                encodeURIComponent(initialTheme.current)
              }
            />
          )}
        </>
      ) : (
        <p>Check the budget address in your settings.</p>
      )}
    </article>
  );
}
export default function Workspace({
  page,
  theme,
}: {
  page: string;
  theme: string;
}) {
  return page === "Budget" ? (
    <Budget theme={theme} url={settings.budget} />
  ) : (
    <Tools page={page} />
  );
}
