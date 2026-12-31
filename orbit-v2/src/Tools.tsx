import theme from "./features/theme.css?inline";
import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { settings } from "./settings";
import * as Panels from "./features/Panels";
import { attach } from "./features/runtime";
import base from "./features/style.css?inline";
import orbit from "./features/orbit.css?inline";
import calendar from "./features/calendar.css?inline";
import hub from "./features/ambient-364.css?inline";
import kitchen from "./features/family-kitchen-39.css?inline";
import garden from "./features/garden.css?inline";
import cameras from "./features/camera-wall40.css?inline";
import layout from "./features/layout.css?inline";

const styles: Record<string, string> = {
  Family: calendar + hub + kitchen,
  Garden: garden,
  Cameras: cameras,
  Contents: "",
};
const planner = {
  weather: settings.weather,
  verse: settings.verse,
  idle: settings.idle,
  people: settings.calendars,
};
export default function Tools({ page }: { page: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [root, setRoot] = useState<ShadowRoot>(),
    [error, fail] = useState(false);
  const Panel = Panels[page as keyof typeof Panels];
  useLayoutEffect(() => {
    const node = host.current!;
    setRoot(node.shadowRoot || node.attachShadow({ mode: "open" }));
  }, []);
  useLayoutEffect(() => {
    if (!root || error) return;
    return attach(root, page, planner, () => fail(true));
  }, [page, root, planner, error]);
  return error ? (
    <p>
      Unable to open {page}.{" "}
      <a target="_top" href="../orbit/index.html">
        Open original dashboard
      </a>
    </p>
  ) : (
    <div className="nativePanel" data-tool={page} ref={host}>
      {root ? (
        createPortal(
          <>
            <style>{base + orbit + styles[page] + layout + theme}</style>
            <div className="surface">
              <main>
                <Panel />
              </main>
            </div>
          </>,
          root,
        )
      ) : (
        <p>Opening {page}…</p>
      )}
    </div>
  );
}
