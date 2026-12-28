import { splitPaste } from "./quick";
import type { Product, Records, Entry } from "../models";
export type Destination =
  | { screen: "add"; url: string }
  | { screen: "home" | "goals" | "profile" }
  | { screen: "product"; id: string };
export function destination(raw: string | null): Destination | null {
  if (!raw || raw.length > 8192) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== "thaw:" && url.protocol !== "thaw-share:") return null;
    if (url.username || url.password || url.port || url.hash) return null;
    if (url.protocol === "thaw-share:" && url.hostname !== "add") return null;
    const path = decodeURIComponent(url.pathname.slice(1));
    switch (url.hostname) {
      case "profile":
      case "goals":
      case "home":
        return path ? null : { screen: url.hostname };
      case "product":
        return /^[a-zA-Z0-9_-]{1,100}$/.test(path)
          ? { screen: "product", id: path }
          : null;
      case "add": {
        if (url.protocol === "thaw-share:" && url.searchParams.has("text")) {
          const raw = url.searchParams.get("text") ?? "";
          if (raw.length > 4096 || !splitPaste(raw)) return null;
          return { screen: "add", url: raw };
        }
        const link = url.searchParams.get("url") ?? path;
        if (!link) return { screen: "add", url: "" };
        if (
          link.length > 2048 ||
          !/^(https?):\/\//i.test(link) ||
          /\s/.test(link)
        )
          return null;
        const target = new URL(link);
        if (target.username || target.password || !target.hostname) return null;
        return { screen: "add", url: link };
      }
    }
  } catch {
    return null;
  }
  return null;
}
export function shareText(p: Product) {
  const parts = [p.name];
  if (p.url && destination("thaw://add?url=" + encodeURIComponent(p.url))) {
    const url = new URL(p.url);
    parts.push(url.origin + url.pathname);
  }
  return parts.join("\n");
}
export function pending(local: Records, remote: Records): [string, Entry][] {
  const rows: [string, Entry][] = [];
  if (local.settings.updated > remote.settings.updated)
    rows.push(["settings", local.settings]);
  for (const group of ["products", "goals"] as const) {
    for (const entry of Object.values(local[group])) {
      const other = remote[group][entry.id];
      if (!other || entry.updated > other.updated) rows.push([entry.id, entry]);
    }
  }
  return rows;
}
