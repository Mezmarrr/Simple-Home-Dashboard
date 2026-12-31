import { useEffect, useRef, useState } from "react";
import { asNumber, power, useEntity, useSession } from "./ha";
import "./solar-flow.css";

import { settings } from "./settings";
const edge = "M600 540H1000V700H600Z";
const box = "584 524 432 192";
const mask =
  'url("data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' +
      box +
      '" preserveAspectRatio="none"><path d="' +
      edge +
      '" fill="none" stroke="white" stroke-width="10"/></svg>',
  ) +
  '")';
const capacityWatts = settings.capacityWatts;

export default function SolarFlow() {
  const sensor = useEntity(power),
    sun = useEntity("sun.sun"),
    { status } = useSession();
  const value = asNumber(sensor?.state) ?? 0;
  const unit = String(
    sensor?.attributes.unit_of_measurement ?? "W",
  ).toLowerCase();
  const watts = value * (unit === "kw" ? 1000 : unit === "w" ? 1 : 0);
  const active =
    status === "Live" && sun?.state === "above_horizon" && watts > 0;
  const level = Math.sqrt(Math.max(0, Math.min(1, watts / capacityWatts)));
  const layer = useRef<HTMLDivElement>(null),
    rotor = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = layer.current;
    if (!el) return;
    let onscreen = !("IntersectionObserver" in window);
    const refresh = () => setVisible(onscreen && !document.hidden);
    const observer = onscreen
      ? null
      : new IntersectionObserver(([entry]) => {
          onscreen = entry.isIntersecting;
          refresh();
        });
    observer?.observe(el);
    document.addEventListener("visibilitychange", refresh);
    refresh();
    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  useEffect(() => {
    if (active && visible)
      rotor.current
        ?.getAnimations?.()
        .forEach((a) => a.updatePlaybackRate(4 / (6 - 3.8 * level)));
  }, [active, visible, level]);
  return (
    <div
      aria-hidden="true"
      ref={layer}
      className="roofPV"
      data-active={active}
      data-moving={active && visible}
      style={{ opacity: active ? 0.46 + 0.54 * level : 0 }}
    >
      <svg viewBox={box} preserveAspectRatio="none">
        <path
          d={edge}
          stroke="#10141d"
          strokeWidth="14"
          opacity=".58"
          fill="none"
        />
        <path
          d={edge}
          stroke="currentColor"
          strokeWidth="10"
          strokeOpacity=".38"
          fill="currentColor"
          fillOpacity=".1"
        />
        <path d={edge} stroke="currentColor" strokeWidth="4" fill="none" />
      </svg>
      <div
        className="pvTrack"
        style={{ maskImage: mask, WebkitMaskImage: mask }}
      >
        <div className="pvRotor" ref={rotor} />
      </div>
    </div>
  );
}
