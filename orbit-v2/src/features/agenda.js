import { client } from "../queries";
import { useSession } from "../ha";
export default function mount({
  window,
  document,
  listen,
  setInterval,
  clearInterval,
  setTimeout,
  clearTimeout,
}) {
  (() => {
    "use strict";
    const A = window.HouseApp,
      H = A.ha,
      $ = (id) => document.getElementById(id),
      cfg = window.familyPlanner || {},
      demo = !!cfg.demo;
    const root = $("calendar"),
      grid = $("cGrid"),
      dialog = $("cEditor"),
      dayBox = $("cDay");
    const pad = (n) => String(n).padStart(2, "0"),
      ymd = (d) =>
        [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join("-");
    const date = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()),
      add = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
    const stamp = (d) =>
      ymd(d) + "T" + pad(d.getHours()) + ":" + pad(d.getMinutes());
    const fmt = (d, o) => d.toLocaleDateString("en", o),
      clock = (d) =>
        d.toLocaleTimeString("en", { hour: "numeric", minute: "2-digit" });
    const long = (d) =>
        fmt(d, { weekday: "short", day: "numeric", month: "short" }),
      monday = (d) => add(d, -((d.getDay() + 6) % 7));
    const colours = [
      "#d2dce4",
      "#f9d5c9",
      "#d2e0d3",
      "#e2d4fa",
      "#ffdf9e",
      "#bae5e3",
    ];
    let active = false,
      mode = "Month",
      cursor = date(new Date()),
      people = [],
      events = [],
      revision = 0,
      day,
      editing,
      busy = false,
      last = "",
      touch,
      timeout;
    let muted = new Set(A.lsGet("planner.hidden") || []),
      dark = !!A.lsGet("planner.dark");
    function element(tag, cls, txt) {
      const el = document.createElement(tag);
      el.className = cls;
      el.textContent = txt;
      return el;
    }
    function button(txt, cls, click) {
      const el = element("button", cls, txt);
      el.type = "button";
      el.onclick = click;
      return el;
    }
    function range() {
      const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
      const from =
        mode === "Month"
          ? monday(first)
          : mode === "Week"
            ? monday(cursor)
            : cursor;
      const end =
        mode === "Month"
          ? add(
              monday(new Date(first.getFullYear(), first.getMonth() + 1, 0)),
              7,
            )
          : add(from, mode === "Week" ? 7 : 14);
      return [from, end];
    }
    function change(n) {
      cursor =
        mode === "Month"
          ? new Date(cursor.getFullYear(), cursor.getMonth() + n, 1)
          : add(cursor, n * (mode === "Week" ? 7 : 14));
      refresh();
    }
    function discover() {
      people = (
        cfg.people ||
        Object.keys(H.states)
          .filter((k) => k.startsWith("calendar."))
          .sort()
          .map((id, i) => [
            id,
            H.states[id].attributes.friendly_name || id,
            colours[i % colours.length],
          ])
      ).map(([id, name, color]) => ({
        id,
        name,
        color,
        features: demo
          ? 7
          : Number(H.states[id]?.attributes.supported_features || 0),
      }));
    }
    function chips() {
      $("cPeople").replaceChildren(
        ...people.map((p) => {
          const b = button(p.name, "", () => {
            if (muted.has(p.id)) muted.delete(p.id);
            else muted.add(p.id);
            A.lsSet("planner.hidden", [...muted]);
            chips();
            draw();
          });
          b.dataset.letter = p.name.slice(0, 1);
          b.style.setProperty("--t", p.color);
          b.setAttribute("aria-pressed", String(!muted.has(p.id)));
          return b;
        }),
      );
    }
    function eventButton(e, d, full) {
      const when = e.all ? "All day" : e.from < d ? "Continues" : clock(e.from);
      const b = button("", "event", () => edit(d, e));
      b.style.setProperty("--t", e.p.color);
      b.append(
        element("b", "", when),
        document.createTextNode(e.summary + (full ? " · " + e.p.name : "")),
      );
      b.title = e.p.name + " · " + when + " · " + e.summary;
      b.setAttribute("aria-label", b.title);
      return b;
    }
    const onDay = (d) =>
      events.filter(
        (e) => !muted.has(e.p.id) && e.from < add(d, 1) && e.to > d,
      );
    function showDay(d) {
      day = d;
      $("cDate").textContent = long(d);
      const list = onDay(d);
      $("cList").replaceChildren(...list.map((e) => eventButton(e, d, true)));
      if (!list.length) $("cList").textContent = "No visible events";
      $("cNew").hidden = $("cAdd").hidden;
      dayBox.showModal();
    }
    function draw() {
      const [from, end] = range(),
        today = ymd(new Date());
      $("cPeriod").textContent =
        mode === "Month"
          ? fmt(cursor, { month: "long", year: "numeric" })
          : long(from) + " – " + long(add(end, -1));
      for (const m of ["Month", "Week", "Agenda"])
        $("c" + m).setAttribute("aria-pressed", String(m === mode));
      $("cAdd").hidden = !people.some((p) => p.features & 1);
      grid.className = mode.toLowerCase();
      grid.replaceChildren();
      if (mode !== "Agenda")
        for (const n of ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"])
          grid.append(element("div", "weekday", n));
      for (let d = from; d < end; d = add(d, 1)) {
        const list = onDay(d),
          cell = element("div", "datecell", "");
        cell.classList.toggle(
          "other",
          mode === "Month" && d.getMonth() !== cursor.getMonth(),
        );
        cell.classList.toggle("current", ymd(d) === today);
        const n = button(
          mode === "Month" ? d.getDate() : long(d),
          "daynum",
          () => showDay(d),
        );
        n.setAttribute("aria-label", long(d) + " · " + list.length + " events");
        cell.append(n);
        cell.onclick = (e) => {
          if (e.target === cell) showDay(d);
        };
        const limit = mode === "Month" ? 3 : list.length;
        for (const e of list.slice(0, limit))
          cell.append(eventButton(e, d, mode === "Agenda"));
        if (list.length > limit)
          cell.append(
            button("+" + (list.length - limit) + " more", "more", () =>
              showDay(d),
            ),
          );
        grid.append(cell);
      }
      const count = events.filter(
        (e) => !muted.has(e.p.id) && e.from < end && e.to > from,
      ).length;
      $("cStatus").textContent =
        last + " · " + count + " visible event" + (count === 1 ? "" : "s");
    }
    function normal(raw, p) {
      const value = (v) => v?.dateTime || v?.date || v;
      const start = value(raw.start),
        end = value(raw.end),
        all = start?.length === 10;
      const from = new Date(all ? start + "T00:00" : start),
        to = new Date(all ? end + "T00:00" : end);
      return { ...raw, summary: raw.summary || "Untitled", all, from, to, p };
    }
    async function read(p, from, end) {
      if (!H.states[p.id]) throw Error("Missing calendar");
      return client.fetchQuery({
        queryKey: [
          "calendar",
          useSession.getState().user,
          p.id,
          from.getTime(),
          end.getTime(),
        ],
        staleTime: 15000,
        queryFn: async () => {
          const token = await A.getToken();
          const u = new URL(
            "/api/calendars/" + encodeURIComponent(p.id),
            H.url,
          );
          u.searchParams.set("start", from.toISOString());
          u.searchParams.set("end", end.toISOString());
          const res = await fetch(u, {
            headers: { Authorization: "Bearer " + token },
            cache: "no-store",
            signal: AbortSignal.timeout(20000),
          });
          if (!res.ok) throw Error("Calendar unavailable");
          return (await res.json())
            .map((raw) => normal(raw, p))
            .filter((e) => e.to > e.from);
        },
      });
    }
    async function refresh(quiet = false) {
      if (!active) return;
      const seq = ++revision;
      discover();
      chips();
      if (!demo && !H.on) {
        $("cAdd").hidden = true;
        events = [];
        last = "Connect Home Assistant to load your calendars";
        draw();
        return;
      }
      if (!people.length) {
        events = [];
        last = "No calendars found in Home Assistant";
        draw();
        return;
      }
      if (demo) {
        last = "Preview · Sample events only";
        draw();
        return;
      }
      if (!quiet) {
        last = "Loading calendars…";
        events = [];
        draw();
      }
      const result = await Promise.allSettled(
        people.map((p) => read(p, ...range())),
      );
      if (seq !== revision || !active) return;
      const errors = result.flatMap((r, i) =>
        r.status === "rejected" ? [people[i].name] : [],
      );
      events = result
        .flatMap((r) => r.value || [])
        .sort((a, b) => Number(b.all) - Number(a.all) || a.from - b.from);
      last = errors.length
        ? "Unavailable · " + errors.join(", ")
        : "Updated " + clock(new Date());
      draw();
    }
    function setTimes(all, a, b) {
      for (const [id, v] of [
        ["cStart", a],
        ["cEnd", b],
      ]) {
        $(id).type = all ? "date" : "datetime-local";
        $(id).value = all ? ymd(v) : stamp(v);
      }
    }
    function edit(d, e) {
      if (dayBox.open) dayBox.close();
      editing = e;
      const options = e ? [e.p] : people.filter((p) => p.features & 1);
      if (!options.length) return;
      const single = e?.uid && !e.rrule && !e.recurrence_id;
      const write = !e || !!(single && e.p.features & 4);
      $("cOwner").replaceChildren(
        ...options.map((p) => new Option(p.name, p.id)),
      );
      $("cOwner").disabled = !!e;
      $("cTitle").value = e?.summary || "";
      $("cWhere").value = e?.location || "";
      $("cNotes").value = e?.description || "";
      $("cHeading").textContent = !e
        ? "Add event"
        : write
          ? "Edit event"
          : "Event details";
      $("cAll").checked = !!e?.all;
      const start = date(d);
      start.setHours(9);
      setTimes(
        !!e?.all,
        e?.from || start,
        e?.all ? add(e.to, -1) : e?.to || new Date(+start + 3600000),
      );
      for (const id of ["cTitle", "cAll", "cStart", "cEnd", "cWhere", "cNotes"])
        $(id).disabled = !write;
      $("cSave").hidden = !write;
      $("cDelete").hidden = !single || !(e.p.features & 2);
      $("cFeedback").textContent = write
        ? "All-day end dates include the selected day."
        : "Edit recurring or read-only events in the source calendar.";
      dialog.showModal();
    }
    $("cAll").onchange = () => {
      const d = new Date(
        ($("cStart").value.slice(0, 10) || ymd(cursor)) + "T09:00",
      );
      const end = new Date(($("cEnd").value.slice(0, 10) || ymd(d)) + "T10:00");
      setTimes($("cAll").checked, d, end);
    };
    async function save(remove) {
      if (busy) return;
      const p = people.find((x) => x.id === $("cOwner").value),
        e = editing,
        all = $("cAll").checked;
      const a = $("cStart").value,
        b = $("cEnd").value,
        summary = $("cTitle").value.trim();
      const from = new Date(all ? a + "T00:00" : a),
        to = all ? add(new Date(b + "T00:00"), 1) : new Date(b);
      if (!remove && (!summary || !(from < to))) {
        $("cFeedback").textContent =
          "Enter a title and an end after the start.";
        return;
      }
      if (!p || (!demo && !H.on)) return;
      if (remove && !confirm("Delete “" + e.summary + "” from " + p.name + "?"))
        return;
      const payload = {
        type: "calendar/event/" + (remove ? "delete" : e ? "update" : "create"),
        entity_id: p.id,
      };
      if (e) payload.uid = e.uid;
      if (!remove)
        payload.event = {
          summary,
          location: $("cWhere").value,
          description: $("cNotes").value,
          dtstart: all ? ymd(from) : from.toISOString(),
          dtend: all ? ymd(to) : to.toISOString(),
        };
      busy = true;
      $("cSave").disabled = $("cDelete").disabled = $("cClose").disabled = true;
      $("cFeedback").textContent = "Saving…";
      try {
        if (demo) {
          events = events.filter((x) => x !== e);
          if (!remove)
            events.push({
              ...payload.event,
              p,
              from,
              to,
              all,
              uid: e?.uid || String(Date.now()),
            });
          events.sort((a, b) => a.from - b.from);
        } else {
          await A.haCall(payload);
          client.removeQueries({ queryKey: ["calendar"] });
        }
        dialog.close();
        if (!remove) {
          muted.delete(p.id);
          A.lsSet("planner.hidden", [...muted]);
          cursor = date(from);
        }
        refresh();
      } catch (err) {
        $("cFeedback").textContent =
          err.message || "Unable to save. Check calendar permissions.";
      } finally {
        busy = false;
        $("cSave").disabled =
          $("cDelete").disabled =
          $("cClose").disabled =
            false;
      }
    }
    $("cForm").onsubmit = (e) => {
      e.preventDefault();
      save(false);
    };
    $("cDelete").onclick = () => save(true);
    dialog.oncancel = (e) => {
      if (busy) e.preventDefault();
    };
    $("cClose").onclick = () => dialog.close();
    $("cBack").onclick = () => dayBox.close();
    $("cNew").onclick = () => edit(day);
    $("cAdd").onclick = () =>
      edit(
        mode === "Month" &&
          ymd(cursor).slice(0, 7) === ymd(new Date()).slice(0, 7)
          ? new Date()
          : cursor,
      );
    $("cPrev").onclick = () => change(-1);
    $("cNext").onclick = () => change(1);
    $("cToday").onclick = () => {
      cursor = date(new Date());
      refresh();
    };
    $("cRefresh").onclick = () => {
      client.removeQueries({ queryKey: ["calendar"] });
      refresh();
    };
    for (const m of ["Month", "Week", "Agenda"])
      $("c" + m).onclick = () => {
        mode = m;
        refresh();
      };
    function theme() {
      root.classList.toggle("dim", dark);
      $("cTheme").textContent = dark ? "Light" : "Dark";
    }
    $("cTheme").onclick = () => {
      dark = !dark;
      theme();
      A.lsSet("planner.dark", dark);
    };
    theme();
    grid.addEventListener("touchstart", (e) => (touch = e.touches[0]), {
      passive: true,
    });
    grid.addEventListener("touchend", (e) => {
      if (!touch) return;
      const t = e.changedTouches[0],
        dx = t.clientX - touch.clientX;
      if (
        Math.abs(dx) > 65 &&
        Math.abs(dx) > 2 * Math.abs(t.clientY - touch.clientY)
      )
        change(dx < 0 ? 1 : -1);
      touch = null;
    });
    const sleep = $("cSleep");
    function clockFace() {
      const d = new Date(),
        w =
          H.states[cfg.weather] ||
          Object.values(H.states).find((s) =>
            s.entity_id?.startsWith("weather."),
          );
      $("cClock").textContent = pad(d.getHours()) + ":" + pad(d.getMinutes());
      $("cLong").textContent = fmt(d, {
        weekday: "long",
        day: "numeric",
        month: "long",
      });
      const condition = w?.state;
      const sky =
        condition === "partlycloudy"
          ? "Partly cloudy"
          : condition === "clear-night"
            ? "Clear"
            : condition?.replace(/[_-]/g, " ");
      $("cWeather").textContent =
        !w || ["unknown", "unavailable"].includes(condition)
          ? ""
          : [
              w.attributes.temperature != null
                ? Math.round(w.attributes.temperature) +
                  (w.attributes.temperature_unit || "°")
                : "",
              sky,
            ]
              .filter(Boolean)
              .join("  ·  ");
    }
    window.frameClock = clockFace;
    function wake() {
      clearTimeout(timeout);
      sleep.hidden = true;
      window.stopFamilyFrame?.();
      if (active && cfg.idle)
        timeout = setTimeout(() => {
          if (
            dialog.open ||
            dayBox.open ||
            $("hDialog").open ||
            document.hidden
          ) {
            wake();
            return;
          }
          window.familyFrame();
        }, cfg.idle * 1000);
    }
    window.familyFrame = () => {
      clearTimeout(timeout);
      clockFace();
      sleep.hidden = false;
      window.familyPhoto?.();
    };
    window.familyRefresh = () => refresh();
    window.familyAgenda = async () => {
      const d = date(new Date()),
        end = add(d, 1);
      discover();
      const results = demo
        ? []
        : await Promise.allSettled(people.map((p) => read(p, d, end)));
      const list = demo ? events : results.flatMap((r) => r.value || []);
      const items = list
        .filter((e) => e.to > d && e.from < end)
        .sort((a, b) => a.from - b.from)
        .map((e) => ({
          name: e.summary,
          owner: e.p.name,
          colour: e.p.color,
          when: e.all ? "All day" : e.from < d ? "Ongoing" : clock(e.from),
        }));
      return {
        items,
        note: results.some((r) => r.status === "rejected")
          ? "Some calendars are unavailable."
          : "",
      };
    };
    for (const k of ["click", "keydown", "touchmove", "pointermove"])
      listen(
        globalThis.document,
        k,
        () => {
          if (active && sleep.hidden) wake();
        },
        { passive: true },
      );
    sleep.onclick = wake;

    setInterval(() => {
      if (
        active &&
        !root.classList.contains("board") &&
        !document.hidden &&
        !dialog.open &&
        !dayBox.open
      )
        refresh(true);
    }, 60000);
    A.onShow.push((v) => {
      active = v === "calendar";
      revision++;
      wake();
      if (active && !root.classList.contains("board")) refresh();
    });
    A.onConnected.push(() => refresh());
    A.onDisconnected.push(() => {
      if (demo) return;
      revision++;
      events = [];
      people = [];
      editing = null;
      busy = false;
      for (const id of ["cSave", "cDelete", "cClose"]) $(id).disabled = false;
      dialog.close();
      dayBox.close();
      grid.replaceChildren();
      $("cList").replaceChildren();
      $("cPeople").replaceChildren();
      $("cStatus").textContent = "Reconnect Home Assistant";
    });
  })();
}
