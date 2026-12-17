import React, { useState, useRef, useEffect } from "react";
import { registerRootComponent } from "expo";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  Image,
  StyleSheet,
  Modal,
  TextInput,
  Alert,
  Share,
  Linking,
  StatusBar,
  ActivityIndicator,
  FlatList,
  PanResponder,
  useWindowDimensions,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";
import Storage from "expo-sqlite/kv-store";
import Svg, { Path } from "react-native-svg";
const {
  base,
  allowed,
  video,
  search,
  record,
  resume,
  toggle,
  clock,
} = require("./routes");
const icons = {
  Erstellen: "M3 12H21M12 3V21",
  Kommentare: "M3 4H21V17H14L9 21V17H3Z M7 9H17M7 13H13",
  "Gefällt mir": "M3 10H7V21H3Z M7 10L12 3Q16 1 14 10H20Q23 10 20 17L18 21H7",

  Klein: "M4 8L12 16L20 8",
  Mehr: "M5 12h.5M12 12h.5M19 12h.5",
  Pause: "M8 5V19M16 5V19",
  Play: "M6 4L20 12L6 20Z",
  Optionen: "M3 6H9M13 6H21M3 18H13M17 18H21M9 3V9M15 15V21",
  Start: "M3 10L12 3L21 10V21H15V14H9V21H3Z",
  Shorts:
    "M6 6L15 2Q22 1 20 7L16 10L19 11Q23 15 18 18L9 22Q2 23 4 17L8 14L5 13Q1 9 6 6Z M10 10L14 12L10 14Z",
  Suche: "M17 10A7 7 0 1 1 3 10A7 7 0 1 1 17 10M15 15L21 21",
  Abos: "M3 8H21V21H3Z M6 5H18M9 2H15M10 12L14 14.5L10 17Z",
  Du: "M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12 M15 9A3 3 0 1 1 9 9A3 3 0 1 1 15 9 M5 19Q12 10 19 19",
  Merken: "M6 3H18V21L12 16L6 21Z",
  Teilen: "M12 15V2M7 7L12 2L17 7M5 11H3V21H21V11H19",
  Zurück: "M15 4L7 12L15 20",
  Schliessen: "M5 5L19 19M19 5L5 19",
  Aktualisieren: "M20 10A8 8 0 1 0 20 15M20 4V10H14",
};
const red = "#ff354a";
function Icon({ name, color = "white", size = 23 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d={icons[name]}
        stroke={color}
        fill="none"
        strokeWidth={1.9}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </Svg>
  );
}
function Button({ name, action, active = false }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      onPress={action}
      style={s.btn}
    >
      <Icon name={name} color={active ? red : "white"} />
    </Pressable>
  );
}
const bridge = require("./bridge");
const scripts = [bridge(true), bridge(false)];
const topics = [
  "Musik",
  "Gaming",
  "Sport",
  "Nachrichten Schweiz",
  "Technik",
  "Anime",
  "Filme",
  "Dokumentationen",
  "Podcasts",
];
const act = (ref, name, n = 0) =>
  ref.current?.injectJavaScript(
    "window.__pocketAction?.(" +
      JSON.stringify(name) +
      "," +
      Number(n) +
      ");true;",
  );
function stored(key, init) {
  const [v, set] = useState(() => {
    try {
      return JSON.parse(Storage.getItemSync(key) ?? "null") ?? init;
    } catch {
      return init;
    }
  });
  useEffect(() => {
    try {
      Storage.setItemSync(key, JSON.stringify(v));
    } catch {
      console.warn("Speichern fehlgeschlagen", key);
    }
  }, [v, key]);
  return [v, set];
}
function Pill({ text, click, on = false }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={click}
      style={[s.pill, on && { backgroundColor: "#f4f4f5" }]}
    >
      <Text
        style={{ fontSize: 14, fontWeight: "600", color: on ? "#111" : "#eee" }}
      >
        {text}
      </Text>
    </Pressable>
  );
}
function Row({ text, click, detail, danger = false }) {
  return (
    <Pressable onPress={click} style={s.option}>
      <Text style={[s.title, { flex: 1 }, danger && { color: red }]}>
        {text}
      </Text>
      <Text style={s.note}>{detail || "›"}</Text>
    </Pressable>
  );
}
function Sheet({ visible, close, children }) {
  return (
    <Modal
      visible={visible}
      onRequestClose={close}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <View style={[s.root, { paddingTop: 16 }]}>{children}</View>
    </Modal>
  );
}
function external(url) {
  if (!allowed(url) && /^https:\/\//i.test(url || "")) {
    let host;
    try {
      host = new URL(url).hostname;
    } catch {
      return;
    }
    Alert.alert(
      "Extern öffnen?",
      host + " · Safari und PocketPlay verwenden getrennte Anmeldungen.",
      [
        { text: "Abbrechen" },
        {
          text: "Öffnen",
          onPress: () =>
            Linking.openURL(url).catch(() =>
              Alert.alert("Link nicht verfügbar"),
            ),
        },
      ],
    );
  }
}
function Site({
  web,
  source,
  feed = false,
  receive,
  onOpen,
  onBack,
  onCards,
  locked = false,
  mini = false,
}) {
  const [error, fail] = useState(false),
    [busy, wait] = useState(false);
  return (
    <View style={s.root}>
      <WebView
        ref={web}
        style={s.root}
        source={source}
        allowsInlineMediaPlayback
        allowsFullscreenVideo
        allowsBackForwardNavigationGestures={!mini}
        scrollEnabled={!mini && !locked}
        injectedJavaScript={scripts[feed ? 0 : 1]}
        onShouldStartLoadWithRequest={(r) => {
          if (r.isTopFrame === false || r.url === "about:blank") return true;
          if (!allowed(r.url)) {
            if (r.navigationType === "click") external(r.url);
            return false;
          }
          if (
            feed &&
            r.navigationType === "click" &&
            video(r.url) &&
            r.url.includes("/watch?")
          ) {
            onOpen(r.url);
            return false;
          }
          return true;
        }}
        onOpenWindow={(e) => {
          let u = e.nativeEvent.targetUrl;
          if (allowed(u)) onOpen(u);
          else external(u);
        }}
        onLoadStart={() => {
          onCards(null);
          fail(false);
          wait(true);
        }}
        onLoadEnd={() => wait(false)}
        onError={() => {
          onCards(null);
          fail(true);
          wait(false);
        }}
        onContentProcessDidTerminate={() => fail(true)}
        onNavigationStateChange={(n) => onBack(n.canGoBack)}
        onMessage={(e) => {
          let m;
          try {
            m = JSON.parse(e.nativeEvent.data);
          } catch {
            return;
          }
          if (!allowed(m?.url) || typeof m.title !== "string") return;
          if (m.type === "open" && feed && video(m.href)) onOpen(m.href);
          if (m.type === "cards") onCards(normalise(m));
          if (m.type === "state") receive(m);
          if (m.type === "manual")
            Alert.alert(
              "Wiedergabe",
              "Öffne das Video und tippe direkt auf Play im YouTube-Player.",
            );
        }}
      />
      {busy && (
        <ActivityIndicator
          color={red}
          style={{ position: "absolute", top: 8, alignSelf: "center" }}
        />
      )}
      {error && (
        <View style={s.center}>
          <Text style={s.title}>Seite nicht erreichbar</Text>
          <Pill
            text="Erneut versuchen"
            click={() => {
              fail(false);
              web.current?.reload();
            }}
          />
        </View>
      )}
    </View>
  );
}
function Cover({ item, style }) {
  return (
    <Image
      source={{ uri: "https://i.ytimg.com/vi/" + item.id + "/hqdefault.jpg" }}
      style={[{ backgroundColor: "#262626" }, style]}
    />
  );
}
function Avatar({ uri, label }) {
  const style = {
    width: 35,
    height: 35,
    borderRadius: 18,
    backgroundColor: "#3c3944",
    alignItems: "center",
    justifyContent: "center",
  };
  return /^https:\/\/yt3\.(ggpht|googleusercontent)\.com\//.test(uri || "") ? (
    <Image source={{ uri }} style={style} />
  ) : (
    <View style={style}>
      <Text style={s.title}>{label?.[0]?.toUpperCase() || "▶"}</Text>
    </View>
  );
}
function group(items) {
  const shorts = items.filter((x) => x.short);
  const list = items.filter((x) => !x.short);
  if (shorts.length)
    list.splice(
      items.findIndex((x) => x.short),
      0,
      { id: "shorts", shorts },
    );
  return list;
}
function Rail({ items, open, short = false }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{
        paddingHorizontal: 14,
        gap: 10,
        paddingBottom: 15,
      }}
    >
      {items.map((x) => (
        <Pressable
          key={x.id}
          onPress={() => open(x.url)}
          style={{ width: short ? 168 : 148 }}
        >
          <Cover
            item={x}
            style={{
              width: "100%",
              height: short ? 270 : 84,
              borderRadius: 10,
            }}
          />
          <Text
            numberOfLines={2}
            style={{ color: "white", marginTop: 6, fontSize: 14 }}
          >
            {x.title}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}
function Card({ item, open, tools, progress, details }) {
  if (item.shorts)
    return (
      <View style={{ backgroundColor: "#1c1c1d", marginBottom: 9 }}>
        <View style={s.row}>
          <Icon name="Shorts" color={red} />
          <Text style={s.heading}>Shorts</Text>
        </View>
        <Rail short items={item.shorts} open={open} />
      </View>
    );
  return (
    <View
      style={{
        backgroundColor: "#1b1b1c",
        marginBottom: 8,
        borderBottomLeftRadius: 14,
        borderBottomRightRadius: 14,
      }}
    >
      <Pressable onPress={() => open(item.url)}>
        <Cover item={item} style={{ width: "100%", aspectRatio: 16 / 9 }} />
        {!!item.duration && (
          <Text
            style={{
              position: "absolute",
              right: 9,
              bottom: 8,
              backgroundColor: "#000c",
              fontSize: 12,
              fontWeight: "600",
              color: "white",
              padding: 3,
              borderRadius: 5,
            }}
          >
            {item.duration}
          </Text>
        )}
        {!!progress?.total && (
          <View
            style={{
              position: "absolute",
              bottom: 0,
              height: 3,
              backgroundColor: red,
              width: (100 * progress.pos) / progress.total + "%",
            }}
          />
        )}
        <Text
          numberOfLines={2}
          style={[
            s.title,
            { paddingHorizontal: 15, paddingTop: 11, lineHeight: 21 },
          ]}
        >
          {item.title}
        </Text>
      </Pressable>
      <View style={[s.line, { padding: 9, paddingLeft: 15, gap: 8 }]}>
        <Avatar uri={item.avatar} label={item.info[0]} />
        <Pressable onPress={() => open(item.url)} style={{ flex: 1 }}>
          <Text numberOfLines={1} style={{ fontSize: 13, color: "#ccc" }}>
            {item.info[0] || "YouTube"}
          </Text>
          <Text
            numberOfLines={1}
            style={{ fontSize: 12, color: "#aaa", marginTop: 3 }}
          >
            {item.info.slice(1).join(" · ") || item.duration}
          </Text>
        </Pressable>
        <View style={s.line}>
          <Button name="Gefällt mir" action={() => details(item, false)} />
          <Button name="Kommentare" action={() => details(item, true)} />
          {tools(item)}
        </View>
      </View>
    </View>
  );
}
function normalise(m) {
  if (!Array.isArray(m.items)) return null;
  const items = m.items
    .filter(
      (x) =>
        x &&
        typeof x.id === "string" &&
        /^[\w-]{11}$/.test(x.id) &&
        typeof x.title === "string" &&
        Array.isArray(x.info) &&
        x.info.every((t) => typeof t === "string") &&
        typeof x.duration === "string",
    )
    .map((x) => ({
      ...x,
      url: base + (x.short ? "shorts/" : "watch?v=") + x.id,
    }));
  return {
    items,
    edge: Number.isFinite(m.edge) && m.edge > 0.2 && m.edge < 1.1 ? m.edge : 0,
    owner: typeof m.owner === "string" ? m.owner : "",
    avatar: m.avatar,
    url: m.url,
  };
}
function App() {
  const feed = useRef(null),
    player = useRef(null);
  const [page, setPage] = useState({ uri: base }),
    [watch, setWatch] = useState(null);
  const [mini, shrink] = useState(false),
    [tab, setTab] = useState("Start");
  const [back, setBack] = useState(false),
    [pback, setPback] = useState(false);
  const [media, setMedia] = useState({}),
    [inline, setInline] = useState(null);
  const [saved, setSaved] = stored("saved", []),
    [history, setHistory] = stored("history", []);
  const [lists, setLists] = stored("lists", []),
    [queries, setQueries] = stored("queries", []);
  const [forward, setForward] = stored("jump", 10),
    [track, setTrack] = stored("track", true);
  const [panel, show] = useState(""),
    [q, query] = useState(""),
    [name, rename] = useState(""),
    [filter, find] = useState("");
  const [shelf, setShelf] = useState("Weiter"),
    [chosen, choose] = useState(null);
  const [topic, setTopic] = useState("Alle");
  const [catalog, catalogue] = useState(null),
    [detail, describe] = useState(null),
    [web, setWeb] = useState(false),
    [raw, setRaw] = useState(false),
    [browse, setBrowse] = useState(false);
  const pending = useRef(false);
  const { width, height } = useWindowDimensions();
  const library = tab === "Du",
    full = watch && !mini;
  const clip = media.url ? video(media.url, media.title) : video(watch?.uri);
  const [checkpoint, setCheckpoint] = useState(null);
  const last = useRef("");
  const [loadingPage, setLoadingPage] = useState(true);
  useEffect(() => {
    setLoadingPage(true);
    const timer = setTimeout(() => setLoadingPage(false), 3200);
    return () => clearTimeout(timer);
  }, [page.seq]);
  const nativeFeed =
    !!catalog?.items.length && !web && !library && !inline && tab !== "Shorts";
  const nativeWatch = !!(
    clip &&
    media.has &&
    detail?.edge &&
    detail.url === media.url &&
    !raw &&
    height > width &&
    !media.advert
  );
  const selected = catalog?.items.find((x) => x.id === clip?.id);
  function enter(id) {
    setShelf(id);
    find("");
    setBrowse(true);
  }
  function webDetails(comments) {
    setRaw(true);
    if (comments) act(player, "comments");
  }
  function details(x, comments) {
    play(x.url);
    if (watch?.uri === x.url && comments) {
      webDetails(true);
      return;
    }
    pending.current = comments;
    setRaw(true);
  }
  function playerCards(d) {
    describe(d);
    if (d && pending.current && d.edge) {
      pending.current = false;
      act(player, "comments");
    }
  }
  function card({ item }) {
    return (
      <Card
        item={item}
        tools={tools}
        progress={history.find((y) => y.id === item.id)}
        open={open}
        details={details}
      />
    );
  }
  const drag = PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => g.dy > 8 && g.dy > Math.abs(g.dx),
    onPanResponderRelease: (_, g) => {
      if (g.dy > 35 || g.vy > 0.7) size(true);
    },
  });
  function size(small) {
    if (!small) act(feed, "pause");
    shrink(small);
    act(player, "mini", small ? 1 : 0);
  }
  function close() {
    act(player, "pause");
    setWatch(null);
    shrink(false);
    setMedia({});
    setPback(false);
    last.current = "";
    setCheckpoint(null);
  }
  function play(uri) {
    pending.current = false;
    setRaw(false);
    show("");
    act(feed, "pause");
    if (watch?.uri === uri && clip?.id === video(uri)?.id) {
      size(false);
      return;
    }
    act(player, "pause");
    last.current = "";
    setMedia({});
    setCheckpoint(null);
    shrink(false);
    setPback(false);
    describe(null);
    setWatch({ uri, seq: Date.now() });
  }
  function go(uri, t = "Start", label = "Alle") {
    show("");
    act(feed, "pause");
    catalogue(null);
    setWeb(false);
    setTab(t);
    setTopic(label);
    setInline(null);
    if (watch) {
      if (t === "Shorts") close();
      else if (full) size(true);
    }
    setPage({ uri, seq: Date.now() });
    setBack(false);
  }
  function open(u) {
    if (!allowed(u)) return;
    if (video(u) && !u.includes("/shorts/")) play(u);
    else go(u, u.includes("/shorts/") ? "Shorts" : "Start");
  }
  function select(t) {
    if (t === "Suche") {
      query("");
      show("Suche");
      return;
    }
    if (t === "Erstellen") {
      choose(null);
      rename("");
      show("Neue Playlist");
      return;
    }
    if (t === "Du") {
      setBrowse(false);
      act(feed, "pause");
      setTab(t);
      if (full) size(true);
      return;
    }
    go(
      base + { Start: "", Shorts: "shorts/", Abos: "feed/subscriptions" }[t],
      t,
    );
  }
  function submit(str) {
    const value = str.trim();
    if (!value) return;
    if (video(value)) {
      open(search(value));
      return;
    }
    if (track)
      setQueries((a) => [value, ...a.filter((x) => x !== value)].slice(0, 25));
    go(search(value), "Suche", value);
  }
  function receive(m, isPlayer) {
    const v = video(m.url, m.title);
    if (isPlayer) {
      setMedia(m);
      if (v && last.current !== v.id) {
        last.current = v.id;
        const prev = history.find((x) => x.id === v.id);
        setCheckpoint(
          track && resume(prev) && !/[?&](t|start)=/.test(m.url) ? prev : null,
        );
      }
    } else {
      if (m.playing && (nativeFeed || library || full || (watch && !v))) {
        act(feed, "pause");
        return;
      }
      if (m.playing && mini && watch && v) act(player, "pause");
      setInline(v);
    }
    if (
      v &&
      track &&
      !m.advert &&
      m.total > 0 &&
      (m.pos > 0 || m.ended) &&
      (m.pos % 4 === 0 || !m.playing || m.ended)
    )
      setHistory((a) => record(a, v, m.ended ? m.total : m.pos, m.total));
  }
  function more(v) {
    choose(v);
    show("Video");
  }
  function share(v, sec) {
    Share.share({
      message: v.url + (sec ? "&t=" + Math.floor(sec) + "s" : ""),
    }).catch(() => {});
  }
  function create() {
    const val = name.trim();
    if (!val) return;
    if (lists.some((l) => l.name.toLowerCase() === val.toLowerCase())) {
      Alert.alert("Dieser Name ist schon vergeben.");
      return;
    }
    const id = "p" + Date.now();
    setLists([{ id, name: val, items: chosen ? [chosen] : [] }, ...lists]);
    rename("");
    setShelf(id);
    find("");
    show("");
  }
  const custom = lists.find((l) => l.id === shelf);
  const items = (
    custom?.items ??
    (shelf === "Merkliste"
      ? saved
      : shelf === "Verlauf"
        ? history
        : history.filter(resume))
  ).filter((x) => x.title.toLowerCase().includes(filter.trim().toLowerCase()));
  const ratio = Math.min(0.49, 206 / width),
    h = (width * ratio * 9) / 16;
  const playButton = (
    <Button
      name={media.playing ? "Pause" : "Play"}
      action={() => act(player, "toggle")}
    />
  );
  const tools = (v) =>
    v && (
      <>
        <Button
          name="Merken"
          active={saved.some((x) => x.id === v.id)}
          action={() => setSaved((a) => toggle(a, v))}
        />
        <Button name="Mehr" action={() => more(v)} />
      </>
    );
  return (
    <SafeAreaProvider>
      <SafeAreaView style={s.root}>
        <StatusBar barStyle="light-content" />
        <View style={{ flex: 1, overflow: "hidden" }}>
          <View style={s.root} accessibilityElementsHidden={!!full}>
            <View style={[s.row, tab === "Shorts" && { display: "none" }]}>
              {!library && back && (
                <Button name="Zurück" action={() => feed.current?.goBack()} />
              )}
              <Pressable style={s.brand} onPress={() => select("Start")}>
                <View style={s.logo}>
                  <Text style={{ color: "white", fontWeight: "800" }}>▶</Text>
                </View>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={[s.word, { flexShrink: 1 }]}
                >
                  PocketPlay
                </Text>
              </Pressable>
              {!library && tools(inline)}
              {library && browse && (
                <Button name="Zurück" action={() => setBrowse(false)} />
              )}
              <Button name="Suche" action={() => select("Suche")} />
              <Button name="Optionen" action={() => show("Einstellungen")} />
            </View>
            <View style={s.root}>
              {!library &&
                inline &&
                !inline.url.includes("/shorts/") &&
                !watch && (
                  <Pressable style={s.pill} onPress={() => play(inline.url)}>
                    <Text style={s.title}>Im PocketPlay-Player öffnen ↗</Text>
                  </Pressable>
                )}
              {tab === "Suche" && !inline && (
                <Pressable
                  onPress={() => {
                    query(topic);
                    show("Suche");
                  }}
                  style={s.pill}
                >
                  <Text numberOfLines={1} style={s.title}>
                    ⌕ {topic}
                  </Text>
                </Pressable>
              )}
              <Site
                key={page.seq || 0}
                web={feed}
                onCards={catalogue}
                feed
                source={{ uri: page.uri }}
                receive={(m) => receive(m, false)}
                onOpen={open}
                onBack={setBack}
              />
              {loadingPage &&
                !nativeFeed &&
                !library &&
                !web &&
                !inline &&
                tab !== "Shorts" &&
                (page.uri === base ||
                  page.uri.startsWith(base + "results?") ||
                  tab === "Abos") && (
                  <View style={s.center}>
                    <ActivityIndicator color="white" />
                    <Text style={s.note}>Videos werden geladen …</Text>
                  </View>
                )}
              {nativeFeed && (
                <View style={[StyleSheet.absoluteFill, s.root]}>
                  <FlatList
                    data={group(catalog.items)}
                    keyExtractor={(x) => x.id}
                    renderItem={card}
                    initialNumToRender={4}
                    windowSize={5}
                    onRefresh={() => go(page.uri, tab, topic)}
                    refreshing={false}
                    onEndReachedThreshold={0.65}
                    onEndReached={() => act(feed, "next")}
                    ListFooterComponent={
                      <View style={{ padding: 15 }}>
                        <Row
                          text="Weitere Videos laden"
                          click={() => act(feed, "next")}
                        />
                        <Row
                          text="YouTube-Ansicht öffnen"
                          click={() => setWeb(true)}
                        />
                      </View>
                    }
                  />
                </View>
              )}
              {library && !browse && (
                <ScrollView style={[StyleSheet.absoluteFill, s.root]}>
                  <View style={[s.line, { gap: 14, padding: 16 }]}>
                    <View
                      style={{
                        width: 66,
                        height: 66,
                        borderRadius: 33,
                        backgroundColor: "#eb4813",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Text style={{ fontSize: 29, color: "white" }}>P</Text>
                    </View>
                    <View>
                      <Text
                        style={{
                          fontWeight: "700",
                          fontSize: 23,
                          color: "white",
                        }}
                      >
                        Mein PocketPlay
                      </Text>
                      <Text style={s.note}>Auf diesem iPhone</Text>
                    </View>
                  </View>
                  <View style={[s.line, { padding: 10 }]}>
                    <Pill
                      text="YouTube-Konto"
                      click={() => go(base + "feed/you")}
                    />
                    <Pill
                      text="+ Playlist"
                      click={() => {
                        choose(null);
                        rename("");
                        show("Neue Playlist");
                      }}
                    />
                  </View>
                  <Pressable style={s.row} onPress={() => enter("Verlauf")}>
                    <Text style={s.heading}>Verlauf ›</Text>
                  </Pressable>
                  {history.length ? (
                    <Rail items={history.slice(0, 12)} open={open} />
                  ) : (
                    <Text style={[s.note, { paddingHorizontal: 15 }]}>
                      Hier erscheinen zuletzt gespielte Videos.
                    </Text>
                  )}
                  <View style={s.row}>
                    <Text style={s.heading}>Mediathek</Text>
                  </View>
                  {[
                    ["Weiter", "Weiterschauen", history.filter(resume)],
                    ["Merkliste", "Merkliste", saved],
                    ...lists.map((l) => [l.id, l.name, l.items]),
                  ].map(([id, label, entries]) => (
                    <Pressable
                      key={id}
                      style={[s.line, { gap: 15, padding: 12 }]}
                      onPress={() => enter(id)}
                    >
                      {entries.length ? (
                        <Cover
                          item={entries[0]}
                          style={{ width: 132, height: 76, borderRadius: 10 }}
                        />
                      ) : (
                        <View
                          style={{
                            width: 132,
                            height: 76,
                            borderRadius: 10,
                            backgroundColor: "#272729",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <Icon name={id === "Weiter" ? "Play" : "Merken"} />
                        </View>
                      )}
                      <View style={{ flex: 1 }}>
                        <Text style={s.title}>{label}</Text>
                        <Text style={s.note}>
                          {entries.length}{" "}
                          {entries.length === 1 ? "Video" : "Videos"}
                        </Text>
                      </View>
                    </Pressable>
                  ))}
                  <View style={{ padding: 15 }}>
                    <Row
                      text="Mit „Mag ich“ markiert"
                      click={() => go(base + "playlist?list=LL")}
                    />
                  </View>
                </ScrollView>
              )}

              {library && browse && (
                <View style={[StyleSheet.absoluteFill, s.root]}>
                  <View style={s.row}>
                    <Text style={s.heading}>Meine Videos</Text>
                    <Pill
                      text="+ Playlist"
                      click={() => {
                        choose(null);
                        rename("");
                        show("Neue Playlist");
                      }}
                    />
                  </View>
                  <ScrollView
                    horizontal
                    style={{ flexGrow: 0, height: 52, flexShrink: 0 }}
                    contentContainerStyle={{
                      alignItems: "center",
                      paddingHorizontal: 8,
                    }}
                  >
                    {[
                      ["Weiter", "Weiterschauen"],
                      ["Merkliste", "Merkliste"],
                      ["Verlauf", "Verlauf"],
                      ...lists.map((x) => [x.id, x.name]),
                    ].map(([id, label]) => (
                      <Pill
                        key={id}
                        text={label}
                        on={shelf === id}
                        click={() => {
                          setShelf(id);
                          find("");
                        }}
                      />
                    ))}
                  </ScrollView>
                  <TextInput
                    style={[s.input, { margin: 12 }]}
                    placeholder="In dieser Liste suchen"
                    placeholderTextColor="#aaa"
                    value={filter}
                    onChangeText={find}
                    clearButtonMode="while-editing"
                  />
                  <ScrollView
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{
                      padding: 12,
                      gap: 15,
                      paddingBottom: 45,
                    }}
                  >
                    {!items.length && (
                      <Text style={s.note}>
                        {filter
                          ? "Keine Treffer"
                          : shelf === "Weiter"
                            ? "Angefangene Videos erscheinen hier, sobald der Player eine Position meldet."
                            : "Hier ist noch kein Video."}
                      </Text>
                    )}
                    {items.map((x) => {
                      const p = history.find((y) => y.id === x.id);
                      return (
                        <View key={x.id} style={s.line}>
                          <Pressable
                            style={s.brand}
                            onPress={() => open(x.url)}
                          >
                            <View>
                              <Image
                                style={{
                                  width: 122,
                                  height: 70,
                                  borderRadius: 9,
                                  backgroundColor: "#222",
                                }}
                                source={{
                                  uri:
                                    "https://i.ytimg.com/vi/" +
                                    x.id +
                                    "/mqdefault.jpg",
                                }}
                              />
                              {p?.total > 0 && (
                                <View
                                  style={{
                                    height: 3,
                                    backgroundColor: red,
                                    width: (122 * p.pos) / p.total,
                                  }}
                                />
                              )}
                            </View>
                            <View style={{ flex: 1 }}>
                              <Text
                                style={[s.title, { fontSize: 14 }]}
                                numberOfLines={3}
                              >
                                {x.title}
                              </Text>
                              {p?.total > 0 && (
                                <Text style={s.note}>
                                  {clock(p.pos)} / {clock(p.total)}
                                </Text>
                              )}
                            </View>
                          </Pressable>
                          <Button name="Mehr" action={() => more(x)} />
                        </View>
                      );
                    })}
                    {custom && (
                      <Row
                        text="Playlist löschen"
                        danger
                        click={() =>
                          Alert.alert("Playlist löschen?", custom.name, [
                            { text: "Abbrechen" },
                            {
                              text: "Löschen",
                              style: "destructive",
                              onPress: () => {
                                setLists(
                                  lists.filter((x) => x.id !== custom.id),
                                );
                                setShelf("Merkliste");
                              },
                            },
                          ])
                        }
                      />
                    )}
                    <Row
                      text="YouTube-Konto öffnen"
                      click={() => go(base + "feed/you")}
                    />
                    <Row
                      text="Mit „Mag ich“ markiert"
                      click={() => go(base + "playlist?list=LL")}
                    />
                  </ScrollView>
                </View>
              )}
            </View>
          </View>
          {watch && (
            <View
              style={
                mini
                  ? {
                      position: "absolute",
                      bottom: 12,
                      right: 10,
                      width: width * ratio,
                      height: h,
                      borderRadius: 10,
                      backgroundColor: "#101010",
                      overflow: "hidden",
                    }
                  : [StyleSheet.absoluteFill, s.root]
              }
            >
              <View
                {...drag.panHandlers}
                style={[
                  s.row,
                  nativeWatch && {
                    position: "absolute",
                    top: 0,
                    left: 0,
                    right: 0,
                    zIndex: 6,
                    height: 42,
                    backgroundColor: "#0004",
                  },
                  mini && { display: "none" },
                ]}
                pointerEvents={nativeWatch ? "box-none" : "auto"}
              >
                <Button name="Klein" action={() => size(true)} />
                {pback && (
                  <Button
                    name="Zurück"
                    action={() => player.current?.goBack()}
                  />
                )}
                <Text
                  style={[s.title, { flex: 1, fontSize: 14 }]}
                  numberOfLines={1}
                >
                  {nativeWatch ? " " : clip?.title || "YouTube"}
                </Text>
                {raw ? (
                  <Pill
                    text="Zurück"
                    click={() => {
                      act(player, "top");
                      setRaw(false);
                    }}
                  />
                ) : (
                  !nativeWatch && tools(clip)
                )}
                <Button name="Schliessen" action={close} />
              </View>
              <View
                style={
                  mini
                    ? { width: width * ratio, height: h, overflow: "hidden" }
                    : s.root
                }
                pointerEvents={mini ? "none" : "auto"}
              >
                <View
                  style={
                    mini
                      ? {
                          width,
                          height: width * 1.35,
                          transformOrigin: "top left",
                          transform: [{ scale: ratio }],
                        }
                      : s.root
                  }
                >
                  <Site
                    key={watch.seq}
                    web={player}
                    onCards={playerCards}
                    locked={nativeWatch}
                    source={{ uri: watch.uri }}
                    receive={(m) => receive(m, true)}
                    onOpen={open}
                    onBack={setPback}
                    mini={mini}
                  />
                </View>
                {!mini && nativeWatch && (
                  <View
                    style={[
                      StyleSheet.absoluteFill,
                      s.root,
                      { top: width * detail.edge },
                    ]}
                  >
                    <FlatList
                      data={group(detail.items)}
                      keyExtractor={(x) => x.id}
                      renderItem={card}
                      ListHeaderComponent={
                        <View style={{ paddingVertical: 9, gap: 10 }}>
                          <Pressable
                            onPress={() => webDetails(false)}
                            style={{ paddingHorizontal: 13 }}
                          >
                            <Text
                              style={[
                                s.title,
                                {
                                  fontSize: 19,
                                  lineHeight: 24,
                                  fontWeight: "700",
                                },
                              ]}
                            >
                              {clip.title}
                            </Text>
                            <Text style={s.note}>
                              {detail.owner || selected?.info?.[0] || "YouTube"}{" "}
                              · mehr
                            </Text>
                          </Pressable>
                          <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={{
                              alignItems: "center",
                              paddingHorizontal: 12,
                              gap: 4,
                            }}
                          >
                            <Avatar
                              uri={detail.avatar || selected?.avatar}
                              label={detail.owner}
                            />
                            <Pill
                              on
                              text="Abo ansehen"
                              click={() => webDetails(false)}
                            />
                            <Button
                              name="Gefällt mir"
                              action={() => webDetails(false)}
                            />
                            <Button name="Teilen" action={() => share(clip)} />
                            {tools(clip)}
                            {playButton}
                            {!!media.total && (
                              <>
                                <Pill
                                  text={"−" + forward + " s"}
                                  click={() => act(player, "jump", -forward)}
                                />
                                <Pill
                                  text={"+" + forward + " s"}
                                  click={() => act(player, "jump", forward)}
                                />
                                <Pill
                                  text={(media.rate || 1) + "×"}
                                  click={() => show("Tempo")}
                                />
                              </>
                            )}
                            <Button
                              name="Aktualisieren"
                              action={() => player.current?.reload()}
                            />
                          </ScrollView>
                          <Pressable
                            onPress={() => webDetails(true)}
                            style={{
                              backgroundColor: "#222224",
                              marginHorizontal: 12,
                              borderRadius: 14,
                              padding: 14,
                              gap: 6,
                            }}
                          >
                            <View style={s.line}>
                              <Text style={[s.title, { flex: 1 }]}>
                                Kommentare
                              </Text>
                              <Icon name="Kommentare" size={18} />
                            </View>
                            <Text style={{ color: "#bdbdbd", fontSize: 14 }}>
                              Auf YouTube lesen und antworten ›
                            </Text>
                          </Pressable>
                        </View>
                      }
                      ListFooterComponent={
                        <View style={{ padding: 16 }}>
                          <Row
                            text="Alle Videodetails auf YouTube"
                            click={() => webDetails(false)}
                          />
                        </View>
                      }
                    />
                  </View>
                )}
              </View>
              {mini ? (
                <View style={StyleSheet.absoluteFill}>
                  <Pressable
                    accessibilityLabel="Vergrössern"
                    style={StyleSheet.absoluteFill}
                    onPress={() => size(false)}
                  />
                  <View
                    style={{
                      position: "absolute",
                      right: 0,
                      top: 0,
                      backgroundColor: "#0007",
                      borderRadius: 18,
                    }}
                  >
                    <Button name="Schliessen" action={close} />
                  </View>
                  <View
                    style={{
                      position: "absolute",
                      left: 0,
                      bottom: 0,
                      backgroundColor: "#0007",
                      borderRadius: 18,
                    }}
                  >
                    {playButton}
                  </View>
                </View>
              ) : (
                <View>
                  {checkpoint &&
                    checkpoint.id === clip?.id &&
                    !!media.total &&
                    !media.advert && (
                      <View style={s.line}>
                        <Pressable
                          style={{ flex: 1, padding: 12 }}
                          onPress={() => {
                            act(player, "seek", checkpoint.pos);
                            setCheckpoint(null);
                          }}
                        >
                          <Text style={{ color: "#80c8ff", fontWeight: "600" }}>
                            Bei {clock(checkpoint.pos)} weiterschauen
                          </Text>
                        </Pressable>
                        <Button
                          name="Schliessen"
                          action={() => setCheckpoint(null)}
                        />
                      </View>
                    )}
                  {media.has && !nativeWatch && (
                    <View
                      style={[
                        s.row,
                        {
                          justifyContent: "space-around",
                          paddingHorizontal: 2,
                        },
                      ]}
                    >
                      {playButton}
                      {!media.advert && !!media.total && (
                        <>
                          <Pill
                            text={"−" + forward + " s"}
                            click={() => act(player, "jump", -forward)}
                          />
                          <Pill
                            text={"+" + forward + " s"}
                            click={() => act(player, "jump", forward)}
                          />
                          <Pill
                            text={(media.rate || 1) + "×"}
                            click={() => show("Tempo")}
                          />
                        </>
                      )}
                      <Button
                        name="Aktualisieren"
                        action={() => player.current?.reload()}
                      />
                    </View>
                  )}
                </View>
              )}
            </View>
          )}
        </View>
        {!full && (
          <View
            style={[
              s.row,
              {
                height: 57,
                borderTopWidth: StyleSheet.hairlineWidth,
                borderColor: "#38383b",
              },
            ]}
          >
            {["Start", "Shorts", "Erstellen", "Abos", "Du"].map((t) => (
              <Pressable
                key={t}
                accessibilityRole="button"
                onPress={() => select(t)}
                style={{ flex: 1, alignItems: "center", gap: 4 }}
              >
                <Icon
                  name={t}
                  size={t === "Erstellen" ? 30 : 22}
                  color={tab === t ? "white" : "#bbb"}
                />
                {t !== "Erstellen" && (
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    style={{
                      fontSize: 10,
                      fontWeight: tab === t ? "700" : "400",
                      color: tab === t ? "white" : "#bbb",
                    }}
                  >
                    {t === "Start"
                      ? "Startseite"
                      : t === "Du"
                        ? "Mein PocketPlay"
                        : t}
                  </Text>
                )}
              </Pressable>
            ))}
          </View>
        )}
        <Sheet visible={!!panel} close={() => show("")}>
          <View style={s.row}>
            <Text style={s.heading}>{panel}</Text>
            <Button name="Schliessen" action={() => show("")} />
          </View>
          <ScrollView
            contentContainerStyle={{ padding: 16, paddingBottom: 75 }}
            keyboardShouldPersistTaps="handled"
          >
            {panel === "Suche" && (
              <>
                <View style={s.line}>
                  <TextInput
                    autoFocus
                    value={q}
                    onChangeText={query}
                    onSubmitEditing={() => submit(q)}
                    returnKeyType="search"
                    placeholder="Suchbegriff oder Videolink"
                    placeholderTextColor="#aaa"
                    clearButtonMode="while-editing"
                    style={[s.input, { flex: 1 }]}
                  />
                  <Button name="Suche" action={() => submit(q)} />
                </View>
                {queries.length > 0 && track && (
                  <>
                    <Text style={s.sub}>Letzte Suchen</Text>
                    {queries
                      .filter((x) => x.toLowerCase().includes(q.toLowerCase()))
                      .map((x) => (
                        <View key={x} style={s.line}>
                          <Pressable
                            style={{ flex: 1, paddingVertical: 12 }}
                            onPress={() => submit(x)}
                          >
                            <Text style={s.title}>{x}</Text>
                          </Pressable>
                          <Button
                            name="Schliessen"
                            action={() =>
                              setQueries(queries.filter((y) => y !== x))
                            }
                          />
                        </View>
                      ))}
                  </>
                )}
                <Text style={s.sub}>Entdecken</Text>
                {topics.map((x) => (
                  <Row key={x} text={x} click={() => submit(x)} />
                ))}
              </>
            )}
            {panel === "Tempo" &&
              [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((x) => (
                <Row
                  key={x}
                  text={x + "×"}
                  detail={media.rate === x ? "✓" : " "}
                  click={() => {
                    act(player, "speed", x);
                    show("");
                  }}
                />
              ))}
            {panel === "Video" && chosen && (
              <>
                <Text style={s.note}>{chosen.title}</Text>
                <Row text="Link teilen" click={() => share(chosen)} />
                {full &&
                  chosen.id === clip?.id &&
                  media.pos > 0 &&
                  !chosen.url.includes("/shorts/") && (
                    <Row
                      text={"Ab " + clock(media.pos) + " teilen"}
                      click={() => share(chosen, media.pos)}
                    />
                  )}
                <Row
                  text="In Safari / YouTube öffnen"
                  click={() =>
                    Linking.openURL(chosen.url).catch(() =>
                      Alert.alert("Link nicht verfügbar"),
                    )
                  }
                />
                <Row
                  text="Merkliste"
                  detail={
                    saved.some((x) => x.id === chosen.id)
                      ? "✓ Entfernen"
                      : "+ Hinzufügen"
                  }
                  click={() => setSaved(toggle(saved, chosen))}
                />
                <Text style={s.sub}>Lokale Playlists</Text>
                {lists.map((l) => (
                  <Row
                    key={l.id}
                    text={l.name}
                    detail={
                      l.items.some((x) => x.id === chosen.id)
                        ? "✓ Entfernen"
                        : "+ Hinzufügen"
                    }
                    click={() =>
                      setLists(
                        lists.map((x) =>
                          x.id === l.id
                            ? { ...x, items: toggle(x.items, chosen) }
                            : x,
                        ),
                      )
                    }
                  />
                ))}
                <Row
                  text="+ Neue Playlist"
                  click={() => {
                    rename("");
                    show("Neue Playlist");
                  }}
                />
                {history.some((x) => x.id === chosen.id) && (
                  <Row
                    danger
                    text="Aus Verlauf entfernen"
                    click={() => {
                      setHistory(history.filter((x) => x.id !== chosen.id));
                      show("");
                    }}
                  />
                )}
              </>
            )}
            {panel === "Neue Playlist" && (
              <>
                <TextInput
                  autoFocus
                  placeholder="Name der Playlist"
                  value={name}
                  onChangeText={rename}
                  maxLength={50}
                  onSubmitEditing={create}
                  style={s.input}
                  placeholderTextColor="#aaa"
                />
                <Row text="Erstellen" click={create} />
              </>
            )}
            {panel === "Einstellungen" && (
              <>
                <Row
                  text="Videokarten"
                  detail={web ? "Web" : "App"}
                  click={() => {
                    setWeb(!web);
                    show("");
                  }}
                />
                <Text style={s.sub}>Wiedergabe · Sprungweite</Text>
                <View style={s.line}>
                  {[5, 10, 15, 30].map((x) => (
                    <Pill
                      key={x}
                      text={x + " s"}
                      click={() => setForward(x)}
                      on={forward === x}
                    />
                  ))}
                </View>
                <Text style={s.sub}>Auf diesem Gerät</Text>
                <Row
                  text="Verlauf und Positionen speichern"
                  detail={track ? "Ein" : "Aus"}
                  click={() => setTrack(!track)}
                />
                <Row
                  danger
                  text="Such- und Videoverlauf löschen"
                  click={() =>
                    Alert.alert(
                      "Verlauf löschen?",
                      "Merkliste und Playlists bleiben erhalten.",
                      [
                        { text: "Abbrechen" },
                        {
                          text: "Löschen",
                          style: "destructive",
                          onPress: () => {
                            setQueries([]);
                            setHistory([]);
                            setCheckpoint(null);
                          },
                        },
                      ],
                    )
                  }
                />
                <Row
                  text="Seite neu laden"
                  click={() => {
                    show("");
                    feed.current?.reload();
                  }}
                />
                <Text style={s.sub}>PocketPlay 2.2 · Expo Go</Text>
                <Text style={s.note}>
                  YouTube liefert Feed, Wiedergabe, Kommentare und Abos. Google
                  kann die Anmeldung in dieser Ansicht einschränken. Lokale
                  Listen sind unabhängig vom Google-Konto. Deine Auswahl zum
                  Verlauf betrifft nur PocketPlay.
                </Text>
              </>
            )}
          </ScrollView>
        </Sheet>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
const s = StyleSheet.create({
  line: { flexDirection: "row", alignItems: "center" },
  input: {
    backgroundColor: "#242428",
    borderRadius: 18,
    paddingHorizontal: 15,
    paddingVertical: 12,
    color: "white",
    fontSize: 16,
  },
  option: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: "#323236",
  },
  heading: {
    color: "white",
    fontSize: 22,
    fontWeight: "700",
    flex: 1,
    paddingLeft: 7,
  },
  sub: {
    color: "#999aa2",
    fontSize: 14,
    marginTop: 25,
    marginBottom: 9,
    fontWeight: "600",
  },
  root: { flex: 1, backgroundColor: "#0c0c0e" },
  row: {
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
  },
  brand: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingLeft: 5,
  },
  logo: {
    backgroundColor: red,
    width: 31,
    height: 23,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  word: {
    color: "white",
    fontSize: 19,
    fontWeight: "800",
    letterSpacing: -0.8,
  },
  btn: {
    height: 44,
    width: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  pill: {
    backgroundColor: "#29292d",
    borderRadius: 23,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginHorizontal: 4,
  },
  center: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    gap: 20,
    backgroundColor: "#111",
  },
  title: { color: "white", fontSize: 16, fontWeight: "600" },
  link: { color: "#ff6276", fontSize: 16, paddingVertical: 12 },
  note: { color: "#aaa", fontSize: 15, lineHeight: 22 },
});
registerRootComponent(App);
