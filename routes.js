const base = "https://m.youtube.com/";
const hosts = [
  "m.youtube.com",
  "www.youtube.com",
  "youtube.com",
  "music.youtube.com",
  "youtu.be",
];
function allowed(url) {
  try {
    const u = new URL(url);
    return (
      u.protocol === "https:" &&
      !u.username &&
      !u.password &&
      !u.port &&
      [...hosts, "consent.youtube.com", "consent.google.com"].includes(
        u.hostname,
      )
    );
  } catch {
    return false;
  }
}
function video(url, title = "") {
  if (!allowed(url)) return null;
  const u = new URL(url);
  if (!hosts.includes(u.hostname)) return null;
  const short = u.pathname.startsWith("/shorts/");
  const id =
    u.hostname === "youtu.be"
      ? u.pathname.slice(1)
      : u.pathname === "/watch"
        ? u.searchParams.get("v")
        : u.pathname.match(/^\/(?:shorts|live|embed)\/([\w-]{11})\/?$/)?.[1];
  if (!id || !/^[\w-]{11}$/.test(id)) return null;
  const label = String(title || "")
    .replace(/^\(\d+\)\s*/, "")
    .replace(/\s*- YouTube$/, "")
    .trim();
  return {
    id,
    title: label && label !== "YouTube" ? label.slice(0, 180) : "Video · " + id,
    url: base + (short ? "shorts/" + id : "watch?v=" + id),
  };
}
function search(q) {
  const value = q.trim(),
    v = video(value);
  if (!v) return base + "results?search_query=" + encodeURIComponent(value);
  const source = new URL(value),
    out = new URL(v.url);
  for (const key of ["t", "start", "list", "index", "lc"])
    if (source.searchParams.has(key))
      out.searchParams.set(key, source.searchParams.get(key));
  return out.toString();
}
function clock(seconds) {
  const v = Math.floor(Math.max(0, Number(seconds) || 0));
  return (
    (v >= 3600 ? Math.floor(v / 3600) + ":" : "") +
    String(Math.floor(v / 60) % 60).padStart(2, "0") +
    ":" +
    String(v % 60).padStart(2, "0")
  );
}
function record(list, item, pos, total) {
  if (
    !item ||
    !Number.isFinite(pos) ||
    !Number.isFinite(total) ||
    pos < 0 ||
    total <= 0
  )
    return list;
  const prev = list.find((x) => x.id === item.id);
  const title =
    item.title.startsWith("Video · ") && prev ? prev.title : item.title;
  const entry = { ...item, title, pos: Math.min(pos, total), total };
  return [entry, ...list.filter((x) => x.id !== item.id)].slice(0, 150);
}
function resume(x) {
  return x?.pos >= 5 && x.total - x.pos > 8 && !x.url.includes("/shorts/");
}
function toggle(items, item) {
  return items.some((x) => x.id === item.id)
    ? items.filter((x) => x.id !== item.id)
    : [item, ...items];
}
module.exports = {
  base,
  allowed,
  video,
  search,
  clock,
  record,
  resume,
  toggle,
};
