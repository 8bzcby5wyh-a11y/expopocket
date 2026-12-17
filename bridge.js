// Runs only in the first-party YouTube main frame. Leave ads, consent and login controls alone.
const source = String.raw`(function install(feed) {
  if (
    !["www.youtube.com", "youtube.com", "m.youtube.com"].includes(
      location.hostname,
    ) ||
    window.__pocketInstalled
  )
    return;
  window.__pocketInstalled = true;
  const send = (type, fields = {}) =>
    window.ReactNativeWebView.postMessage(
      JSON.stringify({
        type,
        url: location.href,
        title: document.title,
        ...fields,
      }),
    );
  const css = document.createElement("style");
  css.textContent = "ytm-pivot-bar-renderer{display:none!important}";
  document.head.appendChild(css);
  const media = () =>
    Array.from(document.querySelectorAll("video"))
      .filter((v) => v.getBoundingClientRect().width > 0)
      .sort(
        (a, b) =>
          Number(a.paused) - Number(b.paused) || b.clientWidth - a.clientWidth,
      )[0];
  const ad = () => !!document.querySelector(".ad-showing,.ad-interrupting");
  if (feed)
    window.addEventListener(
      "click",
      (e) => {
        if (e.defaultPrevented || !e.isTrusted || e.button !== 0) return;
        const a = e.target.closest?.("a[href]");
        if (
          !a ||
          a.closest(
            "ytm-ad-slot-renderer,ytm-promoted-video-renderer,.ad-showing",
          )
        )
          return;
        const u = new URL(a.href, location.href);
        if (
          u.protocol !== "https:" ||
          !["www.youtube.com", "youtube.com", "m.youtube.com"].includes(
            u.hostname,
          ) ||
          u.pathname !== "/watch" ||
          !/^[-\w]{11}$/.test(u.searchParams.get("v") || "")
        )
          return;
        send("open", { href: u.href });
        e.preventDefault();
        e.stopImmediatePropagation();
      },
      true,
    );
  let last = "",
    mini = false,
    original = 0;
  function state(force = false) {
    const v = media(),
      advert = ad();
    const valid = v && !advert && Number.isFinite(v.duration) && v.duration > 0;
    const fields = {
      has: !!v,
      advert,
      playing: !!v && !v.paused,
      pos: valid ? Math.floor(v.currentTime) : 0,
      total: valid ? Math.ceil(v.duration) : 0,
      rate: v?.playbackRate || 1,
      ended: !!v?.ended,
    };
    const key = JSON.stringify(fields) + document.title + location.href;
    if (key !== last || force) {
      send("state", fields);
      last = key;
    }
  }
  let previous="";
  function collect(){
    const path=location.pathname;
    const home=["/","/results","/feed/subscriptions"].includes(path);
    const v=media();
    const rect=v?.getBoundingClientRect();
    const blocked=!!document.querySelector('ytm-consent-bump-v2-renderer,[role="dialog"]:not([hidden]):not([aria-hidden="true"])');
    const items=[],seen=new Set();
    const val=e=>(e?.textContent||"").trim().replace(/\s+/g," ");
    const avatar=e=>e?.querySelector('img[src*="yt3."]')?.src||"";
    if(!blocked && (feed?home:path==="/watch")){
      for(const a of document.querySelectorAll('a[href*="/watch?"],a[href*="/shorts/"]')){
        if(items.length>=180)break;
        const u=new URL(a.href,location.href);
        const short=u.pathname.startsWith("/shorts/");
        const id=short?u.pathname.split("/")[2]:u.searchParams.get("v");
        if(!/^[-\w]{11}$/.test(id||"")||seen.has(id)||(!feed&&id===new URL(location.href).searchParams.get("v")))continue;
        const card=a.closest('ytm-video-with-context-renderer,ytm-rich-item-renderer,ytm-compact-video-renderer,ytm-video-renderer,yt-lockup-view-model,ytm-shorts-lockup-view-model,ytm-shorts-lockup-view-model-v2,ytm-reel-item-renderer,ytm-media-item,ytm-video-card-renderer')||a.parentElement;
        if(!card||card.closest('ytm-ad-slot-renderer,ytm-promoted-video-renderer,[hidden]'))continue;
        const title=val(card.querySelector('h3,h4,.media-item-headline,.compact-media-item-headline,[class*="TitleText"],[class*="metadataTitle"]'))||a.getAttribute("aria-label")||val(a);
        if(!title||/^\d+(:\d+)+$/.test(title))continue;
        const info=Array.from(card.querySelectorAll('.yt-core-attributed-string, .ytm-badge-and-byline-item-byline, .byline-item, [class*="MetadataText"],a[href^="/@"],.slim-owner-channel-name')).map(val).filter(x=>x&&x!==title&&x.length<95&&!/^[\d:]+$/.test(x));
        const duration=val(card.querySelector('ytm-thumbnail-overlay-time-status-renderer,[class*="badgeShapeBadgeText"],.time-status')).match(/\d+(?::\d+)+/)?.[0]||"";
        seen.add(id);
        items.push({id,short,title:title.slice(0,180),info:[...new Set(info)].slice(0,3),duration,avatar:avatar(card)});
      }
    }
    const owner=document.querySelector("ytm-slim-owner-renderer,ytm-video-owner-renderer");
    const data={items,owner:val(owner?.querySelector("h3,a[href^='/@'],.slim-owner-channel-name")).slice(0,70),avatar:avatar(owner),edge:!feed&&!blocked&&path==="/watch"&&rect&&rect.width>innerWidth*.8&&rect.top>=-3&&rect.bottom<innerHeight*.75?Math.round(rect.bottom/innerWidth*1000)/1000:0};
    const key=JSON.stringify(data)+location.href;
    if(previous!==key){previous=key;send("cards",data)}
  }
  setInterval(collect,1500);
  setTimeout(collect,150);
  window.__pocketAction = (name, n) => {
    const v = media();
    if(name==="top"){window.scrollTo(0,0);return}
    if(name==="next"){window.scrollTo(0,document.documentElement.scrollHeight);return}
    if(name==="comments"){
      document.querySelector('ytm-comments-entry-point-header-renderer button,ytm-comments-entry-point-header-renderer,ytm-comments-entry-point-renderer')?.click();return;
    }
    if (name === "pause") {
      document.querySelectorAll("video").forEach((x) => x.pause());
      return;
    }
    if (name === "mini") {
      if (n && !mini) original = scrollY;
      mini = !!n;
      if (mini && v)
        window.scrollTo(0, scrollY + v.getBoundingClientRect().top);
      else if (!mini) window.scrollTo(0, original);
      return;
    }
    if (!v) {
      send("manual");
      return;
    }
    if (name === "toggle") {
      if (v.paused) v.play().catch(() => send("manual"));
      else v.pause();
    }
    if (!ad() && Number.isFinite(v.duration)) {
      if (name === "seek") v.currentTime = Math.max(0, Math.min(v.duration, n));
      if (name === "jump")
        v.currentTime = Math.max(0, Math.min(v.duration, v.currentTime + n));
      if (name === "speed") v.playbackRate = n;
    }
    state(true);
  };
  [
    "playing",
    "pause",
    "ended",
    "seeked",
    "ratechange",
    "loadedmetadata",
  ].forEach((k) => document.addEventListener(k, () => state(true), true));
  setInterval(() => state(), 800);
  state();
}
`;
module.exports = (feed) => source + ")(" + JSON.stringify(feed) + ");true;";
