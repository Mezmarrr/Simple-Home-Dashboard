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
      C = window.familyPlanner,
      demo = C.demo;
    const $ = (id) => document.getElementById(id),
      body = $("hBody"),
      msg = $("hStatus"),
      dialog = $("hDialog"),
      form = $("hForm");
    const members = [],
      tabs = [
        "Today",
        "Calendar",
        "To-Do-List",
        "Rewards",
        "Meals",
        "Cookbook",
        "Shopping",
      ];
    const day = (d) =>
      [
        d.getFullYear(),
        String(d.getMonth() + 1).padStart(2, "0"),
        String(d.getDate()).padStart(2, "0"),
      ].join("-");
    const shift = (d, n) =>
        new Date(d.getFullYear(), d.getMonth(), d.getDate() + n),
      label = (d) =>
        d.toLocaleDateString("en", {
          weekday: "short",
          day: "numeric",
          month: "short",
        });
    const now = () => day(new Date()),
      id = () =>
        Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
    const empty = () => ({
      chores: [],
      shopping: [],
      stars: {},
      rewards: [],
      history: [],
      meals: {},
    });
    let version = -1,
      data = empty(),
      tab = "Today",
      active = false,
      week = 0,
      who = members[0],
      busy = false,
      seq = 0,
      photoReady = false,
      photoSeq = 0,
      brief = [],
      briefSeq = 0,
      briefNote = "",
      dateSeen = now();
    function node(tag, text = "", cls = "") {
      const e = document.createElement(tag);
      e.textContent = text;
      e.className = cls;
      return e;
    }
    function btn(text, fn, cls = "") {
      const b = node("button", text, cls);
      b.type = "button";
      b.onclick = fn;
      return b;
    }
    function box(...els) {
      const e = node("div", "", "hRow");
      e.append(...els);
      return e;
    }
    function panel(title, ...els) {
      const p = node("article", "", "hPanel");
      p.append(node("h3", title), ...els);
      return p;
    }
    function grid(...els) {
      const g = node("div", "", "hGrid");
      g.append(...els);
      return g;
    }
    function clear() {
      stopFrame();
      $("cSleep").hidden = true;
      data = empty();
      version = -1;
      photoReady = false;
      brief = [];
      briefSeq++;
      seq++;
      photoSeq++;
      dialog.close();
      body.replaceChildren();
      $("cSleep").style.backgroundImage = "none";
    }
    async function request(type, fields = {}) {
      if (!H.on) throw Error("Connect Home Assistant first.");
      let timeout;
      try {
        return await Promise.race([
          A.haCall({ type: "family_hub/" + type, ...fields }),
          new Promise(
            (_, fail) =>
              (timeout = setTimeout(
                () =>
                  fail(
                    Error(
                      "Request timed out. Refresh to check the latest board.",
                    ),
                  ),
                35000,
              )),
          ),
        ]);
      } finally {
        clearTimeout(timeout);
      }
    }
    function use(r) {
      members.splice(0, members.length, ...(r.members || []));
      if (!members.includes(who)) who = members[0];
      data = r.data || empty();
      version = r.version;
      photoReady = r.photos;
      msg.textContent = demo
        ? "Preview • Changes last until reload"
        : "Shared household • Synced";
      render();
    }
    async function sync() {
      if (demo || !active || busy) return;
      const s = ++seq;
      try {
        const r = await request("board");
        if (s === seq && r.version !== version) use(r);
        else if (s === seq) msg.textContent = "Shared household • Synced";
      } catch {
        if (s === seq)
          msg.textContent = H.on
            ? "Cannot sync. Check the Family Hub integration."
            : "Connect Home Assistant to see shared lists.";
      }
    }
    async function update(fn) {
      if (busy || version < 0) return;
      const next =
        typeof structuredClone === "function"
          ? structuredClone(data)
          : JSON.parse(JSON.stringify(data));
      try {
        fn(next);
      } catch (e) {
        msg.textContent = e.message;
        return;
      }
      busy = true;
      const s = ++seq;
      msg.textContent = "Saving…";
      try {
        const r = demo
          ? { version: version + 1, data: next }
          : await request("board", { version, data: next });
        if (s === seq) {
          use(r);
          dialog.close();
        }
      } catch (e) {
        busy = false;
        await sync();
        msg.textContent = e.message;
        $("hError").textContent = e.message;
      } finally {
        busy = false;
      }
    }
    function field(title, type, value) {
      const l = node("label", title),
        i = node(Array.isArray(type) ? "select" : "input");
      if (Array.isArray(type)) for (const v of type) i.add(new Option(v, v));
      else i.type = type;
      if (type === "number") {
        i.min = 1;
        i.max = 999;
      }
      i.required = type !== "optional";
      i.maxLength = 140;
      i.value = value ?? "";
      l.append(i);
      form.append(l);
      return i;
    }
    function editor(kind, item = {}, key = "") {
      const start = version;
      form.replaceChildren();
      $("hError").textContent = "";
      $("hHeading").textContent = (item.id ? "Edit " : "Add ") + kind;
      const name = field(
        kind === "Meal" ? key.replace("|", " · ") : "Name",
        "text",
        item.name,
      );
      const person =
        kind === "Chore" && field("Assigned to", members, item.person || who);
      const due = kind === "Chore" && field("Due", "date", item.due || now());
      const points =
        ["Chore", "Reward"].includes(kind) &&
        field(
          kind === "Chore" ? "Stars earned" : "Star cost",
          "number",
          item.points || 1,
        );
      const qty =
        kind === "Shopping" && field("Quantity or note", "optional", item.qty);
      const cat =
        kind === "Shopping" &&
        field(
          "Shopping section",
          aisles,
          item.id ? section(item) : aisle === "All" ? "Generic" : aisle,
        );
      if (cat && !item.id && aisle === "All") {
        let manual = false;
        cat.onchange = () => (manual = true);
        name.oninput = () => {
          if (!manual) cat.value = guess(name.value);
        };
      }
      form.append(node("button", "Save", "hPrimary"));
      if (item.id)
        form.append(
          btn("Remove", () => {
            if (confirm("Remove " + item.name + "?")) commit(true);
          }),
        );
      function commit(remove) {
        if (start !== version) {
          $("hError").textContent =
            "Board changed. Reopen this item to use its latest version.";
          return;
        }
        const title = name.value.trim();
        if (!title && !remove) {
          $("hError").textContent = "Enter a name.";
          return;
        }
        update((d) => {
          if (kind === "Meal") {
            if (remove) delete d.meals[key];
            else d.meals[key] = title;
            return;
          }
          const list =
              d[
                { Chore: "chores", Reward: "rewards", Shopping: "shopping" }[
                  kind
                ]
              ],
            i = list.findIndex((o) => o.id === item.id);
          if (remove) {
            list.splice(i, 1);
            return;
          }
          const o = { ...item, id: item.id || id(), name: title };
          if (points) o.points = Number(points.value);
          if (person) {
            o.person = person.value;
            o.due = due.value;
          }
          if (qty) {
            o.qty = qty.value.trim();
            o.aisle = cat.value;
          }
          if (i < 0) list.push(o);
          else list[i] = o;
        });
      }
      form.onsubmit = (e) => {
        e.preventDefault();
        commit(false);
      };
      dialog.showModal();
      name.focus();
    }
    $("hClose").onclick = () => dialog.close();
    function balance(d, p) {
      return d.stars[p] || 0;
    }
    function toggle(d, key) {
      const o = d.chores.find((x) => x.id === key),
        p = o.person;
      const next = balance(d, p) + (o.done ? -o.points : o.points);
      if (next < 0) throw Error("Those stars have already been spent.");
      d.stars[p] = next;
      o.done = !o.done;
    }
    function redeem(d, r, p) {
      if (balance(d, p) < r.points) throw Error("Earn more stars first.");
      d.stars[p] -= r.points;
      d.history.unshift({
        name: r.name,
        person: p,
        points: r.points,
        date: now(),
      });
      d.history.length = Math.min(100, d.history.length);
    }
    function task(o) {
      const title = btn(o.name, () => editor("Chore", o), "hText");
      title.disabled = !!o.done;
      const check = btn(
        o.done ? "✓" : "○",
        () => update((d) => toggle(d, o.id)),
        "hCheck",
      );
      check.setAttribute(
        "aria-label",
        (o.done ? "Undo " : "Complete ") + o.name,
      );
      const sub = node(
        "small",
        o.person +
          " · " +
          (o.due === now() ? "Today" : o.due) +
          " · " +
          o.points +
          " ★",
      );
      if (o.due < now() && !o.done) sub.className = "hLate";
      const info = node("div");
      info.append(title, sub);
      const row = box(check, info);
      row.classList.toggle("hDone", !!o.done);
      return row;
    }
    const meals = ["Breakfast", "Lunch", "Dinner"];
    const aisles = ["Vegetables", "Meat & Deli", "Dairy", "Generic", "Frozen"];
    let aisle = "All",
      opened = "";
    const norm = (s) => s.trim().toLowerCase().replace(/\s+/g, " ");
    function guess(s) {
      for (const [i, re] of [
        [4, /\b(frozen|ice cream|ice blocks|freezer)\b/],
        [
          3,
          /\b(bread|wraps?|rolls?|pasta|rice|powder|stock|sauce|oil|canned|tinned|coconut|peanut butter)\b/,
        ],
        [
          2,
          /\b(milk|cheese|cream|butter|yogh?urt|cheddar|parmesan|feta|mozzarella|eggs?)\b/,
        ],
        [
          1,
          /\b(chicken|pork|beef|mince|ham|sausages?|steak|turkey|bacon|lamb|salami|deli|fish|salmon|prawns?)\b/,
        ],
        [
          0,
          /\b(onions?|lettuce|tomato(es)?|carrots?|potato(es)?|broccoli|zucchini|cucumber|garlic|spinach|mushrooms?|capsicum|peas|beans|basil|chilli|coriander|ginger|salad|pumpkin|celery|cabbage|corn|avocados?)\b/,
        ],
      ])
        if (re.test(norm(s))) return aisles[i];
      return "Generic";
    }
    const section = (o) => (aisles.includes(o.aisle) ? o.aisle : guess(o.name));
    const book = (d = data) => d.meals._kitchen39 || { recipes: [], links: {} };
    function kitchen(d) {
      return (d.meals._kitchen39 ??= { recipes: [], links: {} });
    }
    function selectBox(values, value) {
      const e = node("select");
      for (const v of values) e.add(new Option(v, v));
      e.value = value;
      return e;
    }
    function inputBox(hint, value = "", limit = 100) {
      const e = node("input");
      e.type = "text";
      e.placeholder = hint;
      e.setAttribute("aria-label", hint);
      e.value = value;
      e.maxLength = limit;
      return e;
    }
    function sheet(title) {
      $("hError").textContent = "";
      $("hHeading").textContent = title;
      form.replaceChildren();
      form.onsubmit = (e) => e.preventDefault();
      if (!dialog.open) dialog.showModal();
      dialog.scrollTop = 0;
    }
    function guard(start, fn) {
      if (start !== version) {
        $("hError").textContent =
          "Another screen updated the board. Close and reopen to review the latest list.";
        return;
      }
      if (busy || version < 0) {
        $("hError").textContent = "Wait for sync, then try again.";
        return;
      }
      update(fn);
    }
    function recipeEditor(r) {
      const start = version;
      sheet(r ? "Edit recipe" : "New recipe");
      const title = field("Dinner name", "text", r?.name),
        note = node("textarea");
      note.placeholder = "Method, cookbook page or notes (optional)";
      note.maxLength = 3000;
      note.rows = 4;
      note.value = r?.note || "";
      const rows = node("div", "", "kRows"),
        entries = [];
      function addLine(o) {
        const line = node("div", "", "kLine"),
          name = inputBox("Ingredient", o?.name),
          qty = inputBox("Quantity", o?.qty, 50),
          cat = selectBox(aisles, o ? section(o) : "Generic");
        cat.setAttribute("aria-label", "Shopping section");
        let manual = !!o;
        cat.onchange = () => (manual = true);
        name.oninput = () => {
          if (!manual) cat.value = guess(name.value);
        };
        const x = { name, qty, cat, uid: o?.uid || id() };
        const del = btn("×", () => {
          entries.splice(entries.indexOf(x), 1);
          line.remove();
        });
        del.setAttribute("aria-label", "Remove ingredient");
        line.append(name, qty, cat, del);
        rows.append(line);
        entries.push(x);
        return name;
      }
      for (const o of r?.items || [null]) addLine(o);
      form.append(
        node("strong", "Ingredients · quantity per dinner"),
        rows,
        btn("＋ Ingredient", () => addLine().focus()),
        note,
        node("button", "Save recipe", "hPrimary"),
      );
      if (r)
        form.append(
          btn("Delete recipe", () => {
            if (
              confirm(
                "Delete recipe? Existing planned dinners and shopping entries will stay.",
              )
            )
              guard(start, (d) => {
                const b = kitchen(d);
                b.recipes = b.recipes.filter((x) => x.id !== r.id);
              });
          }),
        );
      form.onsubmit = (e) => {
        e.preventDefault();
        const name = title.value.trim(),
          items = entries.map((x) => ({
            name: x.name.value.trim(),
            qty: x.qty.value.trim(),
            aisle: x.cat.value,
            uid: x.uid,
          }));
        if (!name || !items.length || items.some((x) => !x.name))
          return ($("hError").textContent =
            "Enter a dinner and at least one ingredient. Remove empty rows.");
        if (new Set(items.map((x) => norm(x.name))).size !== items.length)
          return ($("hError").textContent =
            "Combine repeated ingredients into one quantity.");
        if (
          book().recipes.some(
            (x) => x.id !== r?.id && norm(x.name) === norm(name),
          )
        )
          return ($("hError").textContent = "Choose a different recipe name.");
        guard(start, (d) => {
          const list = kitchen(d).recipes,
            o = { name, items, note: note.value.trim(), id: r?.id || id() };
          if (r) list[list.findIndex((x) => x.id === r.id)] = o;
          else list.push(o);
        });
      };
      title.focus();
    }
    function lineText(o) {
      return [o.name, o.qty].filter(Boolean).join(" · ");
    }
    function ingredients(r) {
      const box = node("div", "", "kIngredients");
      for (const o of r.items) box.append(node("div", lineText(o)));
      if (r.note) box.append(node("p", r.note));
      return box;
    }
    function choose(key) {
      const start = version;
      sheet(key.slice(0, 10) + " · Dinner");
      const title = field("One-off dinner", "text", data.meals[key] || "");
      form.append(
        node("button", "Save as text only"),
        node("strong", "Or choose from your cookbook"),
      );
      for (const r of book().recipes)
        form.append(
          btn(
            r.name + "  ›",
            () => {
              if (start === version) review(key, r);
              else $("hError").textContent = "Reopen this dinner to refresh.";
            },
            "hPrimary",
          ),
        );
      if (!book().recipes.length)
        form.append(node("p", "Add regular dinners under Cookbook first."));
      function commit(remove) {
        if (!remove && !title.value.trim()) return;
        guard(start, (d) => {
          delete kitchen(d).links[key];
          if (remove) delete d.meals[key];
          else d.meals[key] = title.value.trim();
        });
      }
      if (data.meals[key])
        form.append(
          btn("Remove dinner", () => {
            if (confirm("Remove this dinner? Shopping entries will stay."))
              commit(true);
          }),
        );
      form.append(
        node(
          "small",
          "Changing a dinner keeps previous shopping entries. Review extras in Shopping.",
        ),
      );
      form.onsubmit = (e) => {
        e.preventDefault();
        commit(false);
      };
    }
    function review(key, r) {
      const start = version,
        prev = book().links[key],
        batch = prev?.id === r.id ? prev.batch : id();
      sheet(r.name);
      form.append(
        node("strong", "Double-check the pantry and fridge first"),
        node(
          "small",
          "Tick what you need. Untick anything you already have. Items on the list are shown so you can check quantities.",
        ),
      );
      const rows = [],
        save = node("button", "", "hPrimary");
      const refresh = () =>
        (save.textContent =
          (key ? "Save dinner" : "Update list") +
          " · Add " +
          rows.filter((x) => x.cb.checked).length +
          " items");
      for (const o of r.items) {
        const source = batch + "-" + o.uid,
          match = data.shopping.find(
            (x) => !x.done && norm(x.name) === norm(o.name),
          ),
          prior = data.shopping.find((x) => x.source === source);
        const cb = node("input");
        cb.type = "checkbox";
        cb.disabled = !!prior;
        cb.checked = !match && !prior;
        cb.onchange = refresh;
        const l = node("label", "", "kPick"),
          text = node("span", lineText(o));
        text.append(
          node(
            "small",
            section(o) +
              (prior
                ? prior.done
                  ? " · Already bought"
                  : " · Already added"
                : match
                  ? " · Listed " + (match.qty || "") + " · Tick for extra"
                  : ""),
          ),
        );
        l.append(cb, text);
        form.append(l);
        rows.push({ cb, o, source });
      }
      form.append(
        btn("Untick all", () => {
          rows.forEach((x) => (x.cb.checked = false));
          refresh();
        }),
        save,
      );
      if (key && data.meals[key] && prev?.id !== r.id)
        form.append(
          node(
            "small",
            "Replaces this dinner. Previous shopping items stay on your list.",
          ),
        );
      refresh();
      form.onsubmit = (e) => {
        e.preventDefault();
        guard(start, (d) => {
          if (key) {
            d.meals[key] = r.name;
            kitchen(d).links[key] = { ...r, batch };
            opened = key;
          }
          for (const { o, cb, source } of rows)
            if (
              cb.checked &&
              !cb.disabled &&
              !d.shopping.some((x) => x.source === source)
            )
              d.shopping.push({
                id: id(),
                name: o.name,
                qty: o.qty,
                aisle: section(o),
                source,
                from: r.name + (key ? " · " + key.slice(0, 10) : ""),
              });
        });
      };
    }
    function meal(d, m) {
      const key = day(d) + "|" + m,
        v = data.meals[key];
      if (m !== "Dinner")
        return btn(
          v || "＋ " + m,
          () => editor("Meal", v ? { name: v, id: key } : {}, key),
          v ? "hMeal" : "hBlank",
        );
      const r = book().links[key];
      if (!r || r.name !== v)
        return btn(v || "＋ Dinner", () => choose(key), v ? "hMeal" : "hBlank");
      const wrap = node("div", "", "kDinner"),
        toggle = btn(
          v + (opened === key ? " ▴" : " ▾"),
          () => {
            opened = opened === key ? "" : key;
            render();
          },
          "hMeal",
        );
      toggle.setAttribute("aria-expanded", String(opened === key));
      wrap.append(toggle);
      if (opened === key)
        wrap.append(
          ingredients(r),
          btn("Check pantry", () => review(key, r), "hPrimary"),
          btn("Change dinner", () => choose(key)),
        );
      return wrap;
    }
    function cookbook() {
      body.append(
        box(
          node("h2", "Cookbook"),
          btn("＋ Recipe", () => recipeEditor(), "hPrimary"),
          btn("Plan dinners", () => select("Meals")),
        ),
        node(
          "p",
          "Choose a recipe in Meals to plan dinner. Shopping only adds ingredients. Planned meals keep the recipe as it was when selected.",
        ),
      );
      const cards = grid();
      for (const r of book().recipes) {
        const det = node("details");
        det.append(
          node("summary", r.items.length + " ingredients"),
          ingredients(r),
        );
        cards.append(
          panel(
            r.name,
            det,
            box(
              btn("Shopping", () => review("", r), "hPrimary"),
              btn("Edit", () => recipeEditor(r)),
            ),
          ),
        );
      }
      body.append(cards);
      if (!book().recipes.length)
        body.append(
          panel(
            "Make your first regular dinner",
            node(
              "p",
              "Give it a name, add ingredients and check each shopping section. Then select it on a dinner date.",
            ),
          ),
        );
    }
    function shopping() {
      const list = data.shopping,
        filter = (o) => aisle === "All" || section(o) === aisle;
      body.append(
        box(
          node("h2", "Shopping"),
          btn("＋ Item", () => editor("Shopping"), "hPrimary"),
          btn("Cookbook", () => select("Cookbook")),
        ),
      );
      const tabs = box(
        ...["All", ...aisles].map((a) =>
          btn(
            a +
              " · " +
              list.filter((x) => !x.done && (a === "All" || section(x) === a))
                .length,
            () => {
              aisle = a;
              render();
            },
            a === aisle ? "hPrimary" : "",
          ),
        ),
      );
      body.append(
        tabs,
        node(
          "small",
          "Unbought items carry over every week. Tap an item to change its quantity or section.",
        ),
      );
      for (const a of aisles) {
        const items = list
          .filter((x) => filter(x) && section(x) === a)
          .sort((x, y) => Number(!!x.done) - Number(!!y.done));
        if (!items.length) continue;
        const card = panel(a);
        for (const o of items) {
          const check = btn(
            o.done ? "✓" : "○",
            () =>
              update((d) => {
                const x = d.shopping.find((i) => i.id === o.id);
                x.done = !x.done;
              }),
            "hCheck",
          );
          check.setAttribute("aria-label", "Toggle " + o.name);
          const info = node("div");
          info.append(btn(lineText(o), () => editor("Shopping", o), "hText"));
          if (o.from) info.append(node("small", o.from));
          const row = box(check, info);
          if (o.done) row.classList.add("hDone");
          card.append(row);
        }
        body.append(card);
      }
      if (!list.some(filter))
        body.append(node("p", "Your list is empty here."));
      if (list.some((x) => filter(x) && x.done))
        body.append(
          btn("Clear bought · " + aisle, () => {
            if (confirm("Remove bought items in " + aisle + "?"))
              update(
                (d) =>
                  (d.shopping = d.shopping.filter(
                    (o) => !filter(o) || !o.done,
                  )),
              );
          }),
        );
    }

    function render() {
      if (!active) return;
      $("calendar").classList.toggle("board", tab !== "Calendar");
      for (const b of $("hTabs").children)
        b.setAttribute("aria-pressed", String(b.textContent === tab));
      body.replaceChildren();
      if (tab === "Calendar") return;
      if (version < 0) {
        body.append(panel("Family Hub", btn("Reconnect to board", sync)));
        return;
      }
      const today = new Date(),
        pending = data.chores
          .filter((o) => !o.done)
          .sort((a, b) => a.due.localeCompare(b.due));
      const header = (t, ...el) => body.append(box(node("h2", t), ...el));
      const add = (k) => btn("＋ " + k, () => editor(k), "hPrimary");
      if (tab === "Today") {
        const weather =
          H.states[C.weather] ||
          Object.values(H.states).find((s) =>
            s.entity_id?.startsWith("weather."),
          );
        const temp = weather?.attributes.temperature;
        const greeting =
          today.getHours() < 12
            ? "Good morning"
            : today.getHours() < 18
              ? "Good afternoon"
              : "Good evening";
        const hero = node("div", "", "hHero");
        hero.append(
          node("small", label(today).toUpperCase()),
          node("h2", greeting + ", family"),
          node(
            "div",
            weather
              ? (temp != null
                  ? temp +
                    (weather.attributes.temperature_unit || "°C") +
                    "  ·  "
                  : "") + weather.state.replaceAll("_", " ")
              : "Weather unavailable",
          ),
          node(
            "p",
            pending.length +
              " open chores   ·   " +
              data.shopping.filter((o) => !o.done).length +
              " items to buy",
          ),
        );
        body.append(hero);
        const verse = H.states[C.verse]; if(verse && !["unknown","unavailable"].includes(verse.state)){hero.append(node("p",String(verse.attributes.text || verse.state)),node("small",String(verse.attributes.reference || "Verse of the day")))}
        const schedule = panel("Today’s plans");
        for (const e of brief) {
          const row = box(
            node("strong", e.when),
            node("span", e.name),
            node("small", e.owner),
          );
          row.style.borderLeft = "4px solid " + e.colour;
          schedule.append(row);
        }
        if (briefNote || !brief.length)
          schedule.append(node("p", briefNote || "No plans today."));
        schedule.append(btn("Open calendar →", () => select("Calendar")));
        const todo = panel("Still to do", ...pending.map(task));
        if (!pending.length) todo.append(node("p", "All caught up."));
        todo.append(add("Chore"));
        const menu = panel("On the menu");
        for (const m of meals) menu.append(node("small", m), meal(today, m));
        body.append(grid(schedule, todo, menu));
        const photo = btn("Start slideshow · 10s", startFrame);
        body.append(
          box(
            photo,
            node(
              "small",
              photoReady
                ? "Immich · Changes every 10 seconds"
                : "Clock mode · Set up Immich in the installer",
            ),
          ),
        );
      }
      if (!members.length && ["To-Do-List", "Rewards"].includes(tab)) {
        body.append(
          panel(
            "Set up members",
            node(
              "p",
              "Add members in the Family Hub profile to use chores and rewards.",
            ),
          ),
        );
        return;
      }
      if (tab === "To-Do-List") {
        header(
          "To-Do-List",
          add("Chore"),
          btn("Clear completed", () => {
            if (confirm("Clear completed chores and keep earned stars?"))
              update((d) => (d.chores = d.chores.filter((o) => !o.done)));
          }),
        );
        body.append(
          grid(
            ...members.map((p, i) => {
              const list = data.chores
                .filter((o) => o.person === p)
                .sort(
                  (a, b) =>
                    Number(!!a.done) - Number(!!b.done) ||
                    a.due.localeCompare(b.due),
                );
              const count = list.filter((o) => o.done).length,
                bar = node("progress");
              bar.max = list.length || 1;
              bar.value = count;
              const card = panel(
                p + "  ·  " + balance(data, p) + " ★",
                node("small", count + " of " + list.length + " done"),
                bar,
                ...list.map(task),
                btn("＋ Assign", () => editor("Chore", { person: p })),
              );
              card.style.setProperty(
                "--person",
                ["#b3dedc", "#fed2b9", "#e1d4fc", "#f5dd94"][i % 4],
              );
              return card;
            }),
          ),
        );
      }
      if (tab === "Rewards") {
        header("Star shop", add("Reward"));
        body.append(
          box(
            ...members.map((p) =>
              btn(
                p + " · " + balance(data, p) + " ★",
                () => {
                  who = p;
                  render();
                },
                who === p ? "hPrimary" : "",
              ),
            ),
          ),
        );
        const shop = grid(
          ...data.rewards.map((r) => {
            const b = btn(
              "Redeem · " + r.points + " ★",
              () => {
                if (
                  confirm(
                    "Spend " +
                      r.points +
                      " stars for " +
                      who +
                      " on " +
                      r.name +
                      "?",
                  )
                )
                  update((d) => redeem(d, r, who));
              },
              "hPrimary",
            );
            b.disabled = balance(data, who) < r.points;
            return panel(
              r.name,
              box(
                b,
                btn("Edit", () => editor("Reward", r)),
              ),
            );
          }),
        );
        body.append(shop);
        if (!data.rewards.length)
          body.append(
            node("p", "Add a reward and set its star cost to get started."),
          );
        body.append(
          panel(
            "Redeemed",
            ...data.history.map((h) =>
              box(
                node("span", h.person + " · " + h.name),
                node("small", h.date + " · −" + h.points + " ★"),
              ),
            ),
          ),
        );
      }
      if (tab === "Meals") {
        body.append(
          box(
            btn("Cookbook", () => select("Cookbook")),
            btn("Shopping", () => select("Shopping")),
            node(
              "small",
              "Tap dinner to choose a recipe or expand ingredients.",
            ),
          ),
        );
        const monday = shift(today, week * 7 - ((today.getDay() + 6) % 7));
        header(
          label(monday) + " – " + label(shift(monday, 6)),
          btn("‹ Week", () => {
            week--;
            render();
          }),
          btn("Today", () => {
            week = 0;
            render();
          }),
          btn("Week ›", () => {
            week++;
            render();
          }),
        );
        const plan = node("div", "", "hPlan");
        plan.append(box(...["Day", ...meals].map((m) => node("strong", m))));
        for (let i = 0; i < 7; i++) {
          const d = shift(monday, i),
            row = box(
              node("strong", label(d)),
              ...meals.map((m) => meal(d, m)),
            );
          if (day(d) === now()) row.classList.add("hCurrent");
          plan.append(row);
        }
        body.append(plan);
      }
      if (tab === "Shopping") shopping();
      if (tab === "Cookbook") cookbook();
    }
    async function briefing() {
      const n = ++briefSeq;
      if (!active || tab !== "Today") return;
      try {
        const result = await window.familyAgenda();
        if (n !== briefSeq) return;
        brief = result.items;
        briefNote = result.note;
      } catch {
        if (n !== briefSeq) return;
        brief = [];
        briefNote = "Calendar unavailable.";
      }
      render();
    }
    function select(name) {
      tab = name;
      render();
      if (name === "Today") briefing();
      if (name === "Calendar") window.familyRefresh();
    }
    for (const b of $("hTabs").children)
      b.onclick = () => select(b.textContent);
    const frame = $("cSleep");
    let slideTimer,
      clockTimer,
      front = 0,
      full = false;
    let previousLayer = null,
      animation = null,
      bag = [],
      lastMove = "";
    function clearLayers() {
      if (animation) animation.cancel();
      animation = null;
      previousLayer = null;
      for (const layer of frame.querySelectorAll(".ambientLayer"))
        layer.remove();
    }
    function moveName() {
      if (!bag.length) {
        bag = ["fade", "left", "right", "up", "down", "drift"];
        for (let k = bag.length - 1; k > 0; k--) {
          const j = Math.floor(Math.random() * (k + 1));
          [bag[k], bag[j]] = [bag[j], bag[k]];
        }
        if (bag.at(-1) === lastMove) bag.unshift(bag.pop());
      }
      return (lastMove = bag.pop());
    }
    function transitionPhoto(src) {
      const old = previousLayer,
        layer = document.createElement("div");
      layer.className = "ambientLayer";
      layer.setAttribute("aria-hidden", "true");
      layer.style.cssText =
        "position:absolute;inset:0;z-index:-1;pointer-events:none;background:center/cover no-repeat;overflow:hidden;";
      layer.style.backgroundImage = 'url("' + src + '")';
      frame.append(layer);
      previousLayer = layer;
      if (!old) return;
      const still = window.matchMedia?.(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      if (still || !layer.animate) {
        old.remove();
        return;
      }
      const move = moveName(),
        timing = { duration: 2500, easing: "cubic-bezier(.42,0,.2,1)" };
      const vector = {
        left: [100, 0],
        right: [-100, 0],
        up: [0, 100],
        down: [0, -100],
      }[move];
      let frames;
      if (vector) {
        const [x, y] = vector;
        const shift = (v) => "translate3d(" + x * v + "%," + y * v + "%,0)";
        frames = [{ transform: shift(1) }, { transform: shift(0) }];
        old.animate([{ transform: shift(0) }, { transform: shift(-0.999) }], {
          ...timing,
          fill: "forwards",
        });
      } else {
        frames = [
          { opacity: 0, transform: move === "drift" ? "scale(1.065)" : "none" },
          { opacity: 1, transform: "none" },
        ];
      }
      const anim = layer.animate(frames, timing);
      animation = anim;
      anim.onfinish = () => {
        old.remove();
        if (animation === anim) animation = null;
      };
    }

    function stopFrame() {
      clearLayers();
      ++photoSeq;
      clearTimeout(slideTimer);
      clearTimeout(clockTimer);
      frame.style.removeProperty("--slide0");
      frame.style.removeProperty("--slide1");
      frame.classList.remove("hasPhoto", "second");
      front = 0;
      if (full && document.fullscreenElement === frame && frame.hidden)
        document.exitFullscreen().catch(() => {});
      if (frame.hidden) full = false;
    }
    function tickClock() {
      if (frame.hidden) return;
      window.frameClock();
      clockTimer = setTimeout(tickClock, 60020 - (Date.now() % 60000));
    }
    function startFrame() {
      window.familyFrame();
      if (
        frame.requestFullscreen &&
        document.fullscreenEnabled &&
        !document.fullscreenElement
      )
        frame
          .requestFullscreen()
          .then(() => {
            full = true;
          })
          .catch(() => {});
    }
    async function loadPhoto() {
      const { src } = await request("photo");
      if (!/^data:image\/(jpeg|png|webp|avif);base64,/.test(src))
        throw Error("Invalid image");
      const img = new Image();
      img.src = src;
      await img.decode();
      return src;
    }
    window.stopFamilyFrame = stopFrame;
    window.familyPhoto = () => {
      stopFrame();
      tickClock();
      $("cPhotoMsg").textContent = "";
      const session = photoSeq;
      const running = () =>
        session === photoSeq && !frame.hidden && active && !document.hidden;
      let photos = [],
        current = "",
        pending = false,
        deadline = 0;
      function display(src) {
        current = src;
        transitionPhoto(src);
        $("cPhotoMsg").textContent = "";
      }
      function schedule() {
        if (!running()) return;
        const candidates = photos.filter((x) => x !== current);
        if (candidates.length) {
          const choice = candidates[0];
          display(choice);
          photos = photos.filter((x) => x !== choice);
          photos.push(choice);
        } else if (!current) $("cPhotoMsg").textContent = "Waiting for photos";
        deadline += 10000;
        if (deadline <= Date.now()) deadline = Date.now() + 10000;
        slideTimer = setTimeout(schedule, deadline - Date.now());
        fill(2);
      }
      async function fill(attempts) {
        if (pending || !running()) return;
        pending = true;
        try {
          for (let i = 0; i < attempts && running(); i++) {
            const src = await loadPhoto();
            if (!running()) return;
            if (photos.includes(src)) continue;
            if (!current) {
              display(src);
              photos.push(src);
              deadline = Date.now() + 10000;
              slideTimer = setTimeout(schedule, 10000);
            } else {
              photos.unshift(src);
              if (photos.length > 4) photos.splice(3, 1);
              if (photos.length >= 3 || attempts === 2) break;
            }
          }
        } catch {
          if (running() && !current)
            $("cPhotoMsg").textContent = "Waiting for Immich";
        } finally {
          pending = false;
        }
        if (running() && !current) slideTimer = setTimeout(begin, 3000);
      }
      function begin() {
        if (!running()) return;
        if (photoReady) fill(4);
        else slideTimer = setTimeout(begin, 2000);
      }
      begin();
    };
    listen(globalThis.document, "visibilitychange", () => {
      if (frame.hidden) return;
      if (document.hidden) stopFrame();
      else window.familyPhoto();
    });
    A.onShow.push((v) => {
      active = v === "calendar";
      if (active) {
        render();
        sync();
        briefing();
      } else {
        briefSeq++;
        photoSeq++;
      }
    });
    A.onConnected.push(() => {
      sync();
      briefing();
    });
    A.onDisconnected.push(() => {
      clear();
      msg.textContent = "Disconnected";
      render();
    });
    setInterval(() => {
      if (!active || document.hidden) return;
      sync();
      if (dateSeen !== now()) {
        dateSeen = now();
        render();
        briefing();
      }
    }, 5000);
    setInterval(() => {
      if (active && !document.hidden) briefing();
    }, 60000);
  })();
}
