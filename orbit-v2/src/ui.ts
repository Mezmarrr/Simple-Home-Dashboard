import { createContext, useContext } from "react";
export const Go = createContext<(name: string) => void>(() => {});
export const useGo = () => useContext(Go);
export const notice = (text: string) =>
  window.dispatchEvent(new CustomEvent("orbit:notice", { detail: text }));
