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
    const crops = [
      [
        "🍅",
        "Tomato",
        "Feb–Apr",
        [2, 3, 4],
        12,
        18,
        "6–8 h",
        "Sow 5 mm deep in trays. Transplant 60 cm apart and stake early.",
        "Compost-rich loam that drains freely. Mulch clear of the stem.",
        "Mix in compost before planting. Switch to tomato feed at flowering.",
        "Soak at the roots when the top 3 cm dries. Keep moisture steady as fruit fills to reduce splitting.",
        "Pick at first blush to ripen indoors if fruit fly is active.",
        "Use cherry types in humid spots. Keep foliage ventilated.",
      ],
      [
        "🥒",
        "Cucumber",
        "Sep–Feb",
        [9, 10, 11, 12, 1, 2],
        7,
        10,
        "6–8 h",
        "Direct sow 2 cm deep, 40 cm apart along a trellis.",
        "Rich, loose soil. Raise the row if water pools after storms.",
        "Add mature compost. Use fruiting vegetable feed once vines flower.",
        "Check the top 2 cm daily, especially when fruiting. Soak the root zone without wetting leaves.",
        "Cut firm green fruit before yellowing. Check every day or two.",
        "Train vines upward for airflow in humid weather.",
      ],
      [
        "🥬",
        "Lettuce",
        "Mar–Sep",
        [3, 4, 5, 6, 7, 8, 9],
        4,
        8,
        "4–6 h",
        "Press loose-leaf seeds into the surface and dust lightly with mix. Thin to 25 cm.",
        "Fine, humus-rich soil that holds moisture without puddles.",
        "Mix in compost. Use a mild leafy vegetable feed after thinning if growth slows.",
        "Shallow roots dry quickly. Check the first centimetre morning and afternoon in heat.",
        "Take outer leaves once hand-sized. Leave the centre growing.",
        "Give afternoon shade in warm months. Sow small batches fortnightly.",
      ],
      [
        "🧅",
        "Onion",
        "Apr–May",
        [4, 5],
        20,
        26,
        "6–8 h",
        "Choose short-day bulb onions. Sow 1 cm deep and thin to 10 cm.",
        "Fine, firm, well-drained beds. Keep bulb shoulders exposed as they swell.",
        "Compost before sowing. Feed lightly during leaf growth. Avoid extra nitrogen as bulbs form.",
        "Check the top 2 cm. Reduce watering as tops fall and stop when curing.",
        "When most tops flop and yellow, lift in dry weather. Cure under airy cover.",
        "Avoid long-day types that may never bulb here.",
      ],
      [
        "🥕",
        "Carrot",
        "Apr–Aug",
        [4, 5, 6, 7, 8],
        10,
        14,
        "6–8 h",
        "Direct sow 5 mm deep. Thin to 5 cm. Avoid transplanting.",
        "Loosen 30 cm of sandy loam. Remove stones and improve drainage to prevent forked roots.",
        "Use sifted mature compost sparingly. Avoid fresh manure and heavy nitrogen.",
        "Keep the surface damp through germination, sometimes three weeks. Then water deeply as the top 2 cm dries.",
        "Check shoulder width and pull one to test size and sweetness.",
        "Try short varieties in shallow beds. Cover exposed shoulders.",
      ],
      [
        "🥔",
        "Potato",
        "Mar–May · Aug–Sep",
        [3, 4, 5, 8, 9],
        12,
        18,
        "6–8 h",
        "Plant certified seed potatoes 10 cm deep and 30 cm apart. Hill soil around growing stems.",
        "Loose, slightly acidic soil. Use a raised bed or grow bag with open drainage holes.",
        "Work in compost and potato fertiliser at planting. Avoid excess nitrogen.",
        "Avoid soggy soil before emergence. Keep evenly moist during tuber growth. Ease off as vines die back.",
        "Lift after foliage dies back and skins resist rubbing. Discard green tubers.",
        "Keep tubers covered from sunlight. Avoid frost pockets and summer heat.",
      ],
      [
        "🌱",
        "Zucchini",
        "Sep–Feb",
        [9, 10, 11, 12, 1, 2],
        6,
        9,
        "6–8 h",
        "Direct sow 2 cm deep on low mounds. Allow 90 cm per plant.",
        "Deep compost-enriched soil with rapid drainage and plenty of air around leaves.",
        "Add compost before sowing. Apply a fruiting feed when picking begins.",
        "Check the top 3 cm daily. Water deeply at the base in the morning if dry.",
        "Cut young fruit at 15–20 cm. Check daily during peak growth.",
        "If small fruit shrivel, hand-pollinate open flowers early in the morning.",
      ],
      [
        "🍓",
        "Strawberry",
        "Mar–May",
        [3, 4, 5],
        12,
        18,
        "6 h",
        "Set rooted runners 30 cm apart with crowns at soil level.",
        "Slightly acidic, free-draining mix. Raise beds in clay.",
        "Use berry feed at flowering. Avoid heavy nitrogen.",
        "Check the top 2 cm daily. Drip below foliage.",
        "Pick evenly red berries with the cap attached.",
        "Use clean straw to keep fruit off wet soil.",
      ],
      [
        "🍉",
        "Watermelon",
        "Sep–Feb",
        [9, 10, 11, 12, 1, 2],
        12,
        16,
        "8 h",
        "Sow 2 cm deep on mounds 1.5 m apart.",
        "Deep sandy loam enriched with compost. Avoid low spots.",
        "Add compost before sowing and fruiting feed at flowering.",
        "Deep soak when the top 3 cm dries. Ease off near ripening.",
        "Look for a cream ground spot and a dried nearest tendril.",
        "Allow vines to spread. Try a compact variety in small beds.",
      ],
      [
        "🍈",
        "Rockmelon",
        "Sep–Jan",
        [9, 10, 11, 12, 1],
        11,
        15,
        "8 h",
        "Sow 2 cm deep, 90 cm apart in warm soil.",
        "Loose mounds with excellent drainage.",
        "Use compost then a fruiting fertiliser at fruit set.",
        "Keep roots evenly moist until ripening. Avoid wet foliage.",
        "Check for fragrance and easy stem release on slip types.",
        "Keep fruit on straw. Wet summers can favour mildew.",
      ],
      [
        "🟣",
        "Passionfruit",
        "Sep–Apr",
        [9, 10, 11, 12, 1, 2, 3, 4],
        40,
        78,
        "6 h",
        "Plant a nursery vine at its original depth, 3 m from other vines, beside strong support.",
        "Deep, freely drained soil. Mound above heavy clay.",
        "Mulch with mature compost. Feed in spring and summer with fruit fertiliser.",
        "Check beneath mulch twice weekly and daily in heat. Soak dry roots deeply.",
        "Collect fully coloured fallen fruit promptly.",
        "Train a single leader to the wire. Protect young vines from frost.",
      ],
      [
        "🍍",
        "Pineapple",
        "Sep–Feb",
        [9, 10, 11, 12, 1, 2],
        78,
        130,
        "6 h",
        "Plant a rooted crown shallowly, 60 cm from neighbours.",
        "Slightly acidic, gritty mix on a raised mound or in a draining pot.",
        "Use small label doses of complete feed during warm growth.",
        "Let the surface dry between drinks. Keep the base out of standing water.",
        "Look for a sweet scent and yellow colour starting at the base.",
        "Allow up to several seasons. Keep spiny leaves away from paths.",
      ],
      [
        "🫑",
        "Capsicum",
        "Aug–Feb",
        [8, 9, 10, 11, 12, 1, 2],
        14,
        20,
        "6 h",
        "Sow 5 mm deep in trays. Space plants 45 cm apart.",
        "Rich, well-drained loam with mulch.",
        "Start fruiting feed when flowers form.",
        "Water when the upper 2 cm dries. Avoid big swings in moisture.",
        "Snip glossy full-sized fruit green or wait for colour.",
        "Stake heavy stems and shade fruit in extreme heat.",
      ],
      [
        "🌶️",
        "Chilli",
        "Aug–Feb",
        [8, 9, 10, 11, 12, 1, 2],
        12,
        20,
        "6 h",
        "Sow 5 mm deep in warm mix. Space 45 cm apart.",
        "Loose compost-rich soil or a draining pot.",
        "Feed lightly at flowering. Avoid excess nitrogen.",
        "Check pots daily. Water when the upper 2 cm dries.",
        "Snip firm fruit at the preferred colour.",
        "Wear gloves when handling hot varieties.",
      ],
      [
        "🍆",
        "Eggplant",
        "Aug–Feb",
        [8, 9, 10, 11, 12, 1, 2],
        14,
        20,
        "6 h",
        "Start in warm trays 5 mm deep. Space 60 cm apart.",
        "Mulched fertile soil on a raised row.",
        "Compost first, then fruiting feed as buds appear.",
        "Soak if dry 3 cm down. Check again in hot winds.",
        "Cut glossy fruit before the skin goes dull.",
        "Stake early to support heavy branches.",
      ],
      [
        "🌽",
        "Sweet corn",
        "Aug–Feb",
        [8, 9, 10, 11, 12, 1, 2],
        10,
        14,
        "8 h",
        "Sow 3 cm deep, 25 cm apart in a block of four short rows.",
        "Deep, well-drained, moisture-holding loam.",
        "Compost generously and side-dress with vegetable feed at knee height.",
        "Check daily during tasselling and silking. Deep water if dry below mulch.",
        "Test a kernel once silks brown. Milky juice indicates readiness.",
        "Blocks improve wind pollination.",
      ],
      [
        "🎃",
        "Pumpkin",
        "Aug–Feb",
        [8, 9, 10, 11, 12, 1, 2],
        14,
        22,
        "6 h",
        "Sow 2 cm deep on mounds 1.5 m apart.",
        "Deep, compost-rich mounds with room for vines.",
        "Feed at vine establishment and again at flowering per label.",
        "Soak at the base when dry 3 cm down. Keep leaves dry.",
        "Wait for hard skin and a corky stalk. Leave a short stem.",
        "Choose bush varieties for tight spaces.",
      ],
      [
        "🫛",
        "Snow peas",
        "Mar–Aug",
        [3, 4, 5, 6, 7, 8],
        8,
        12,
        "6 h",
        "Direct sow 3 cm deep and 8 cm apart beside mesh.",
        "Crumbly soil with good drainage.",
        "Use mature compost. Avoid high nitrogen feed.",
        "Keep seeds out of soggy soil. Check moisture daily when flowering.",
        "Pick flat pods before peas swell.",
        "Choose mildew-resistant varieties in humid areas.",
      ],
      [
        "🫘",
        "Bush beans",
        "Aug–Oct · Feb–May",
        [8, 9, 10, 2, 3, 4, 5],
        7,
        10,
        "6 h",
        "Direct sow 3 cm deep, 15 cm apart.",
        "Light, free-draining soil. Avoid cold wet beds.",
        "Use modest compost and avoid high nitrogen.",
        "Water in gently. Check the upper 3 cm at flowering and pod set.",
        "Snap off tender pods before seeds bulge.",
        "Pick every couple of days to prolong production.",
      ],
      [
        "🥦",
        "Broccoli",
        "Apr–Jul",
        [4, 5, 6, 7],
        12,
        18,
        "6 h",
        "Sow 5 mm deep in trays. Space 45 cm apart.",
        "Firm, rich soil that drains well.",
        "Mix in compost and side-dress after establishment.",
        "Check twice weekly or daily in heat. Keep moisture steady as heads form.",
        "Cut tight green heads before yellow flowers open.",
        "Use fine insect mesh for caterpillars. Leave side shoots.",
      ],
      [
        "🟤",
        "Beetroot",
        "Feb–Oct",
        [2, 3, 4, 5, 6, 7, 8, 9, 10],
        8,
        12,
        "6 h",
        "Direct sow 2 cm deep and thin clusters to 10 cm.",
        "Loose stone-free loam with good drainage.",
        "Use mature compost. Avoid fresh manure.",
        "Water as the top 2 cm dries to prevent woody roots.",
        "Lift at golf-ball to tennis-ball size.",
        "Twist off leaves after lifting.",
      ],
      [
        "🌸",
        "Radish",
        "Mar–Sep",
        [3, 4, 5, 6, 7, 8, 9],
        4,
        6,
        "4 h",
        "Sow 1 cm deep and thin to 5 cm.",
        "Fine loose soil that drains quickly.",
        "A little compost is usually enough.",
        "Check daily. Avoid drying out or sudden soaking.",
        "Pull a test root when shoulders reach packet size.",
        "Sow small batches every two weeks for tender roots.",
      ],
      [
        "🌿",
        "Basil",
        "Aug–Mar",
        [8, 9, 10, 11, 12, 1, 2, 3],
        6,
        9,
        "6 h",
        "Sow 5 mm deep. Space 25 cm apart.",
        "Rich, moist but free-draining mix.",
        "Light leafy feed after repeated cuts.",
        "Check the top 2 cm daily, especially in pots.",
        "Pinch above a pair of leaves once several pairs have formed.",
        "Remove flower buds to extend leaf production.",
      ],
      [
        "🌿",
        "Coriander",
        "Mar–Aug",
        [3, 4, 5, 6, 7, 8],
        5,
        8,
        "4 h",
        "Direct sow 1 cm deep. Thin to 15 cm.",
        "Loose soil that drains well but retains moisture.",
        "Add compost before sowing. Feed lightly after cutting.",
        "Keep seed surface damp, then check the top 2 cm daily.",
        "Cut outside stems leaving the centre to regrow.",
        "Morning sun and afternoon shade slow bolting.",
      ],
    ];
    const A = window.HouseApp,
      demo = false,
      $ = (id) => document.getElementById(id);
    const root = $("garden");
    const today = () => new Intl.DateTimeFormat("sv-SE", {}).format(new Date());
    const date = (s, n = 0) =>
        new Date(Date.parse(s + "T00:00:00Z") + n * 86400000),
      fmt = (s, n = 0) =>
        date(s, n).toLocaleDateString("en", {
          day: "numeric",
          month: "short",
          year: "2-digit",
          timeZone: "UTC",
        });
    const esc = (s) =>
      String(s)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;");
    let board,
      tab = 5,
      month = +today().slice(5, 7),
      busy = false,
      error = "",
      generation = 0;
    const tabs = [
      "What to plant",
      "My garden",
      "Watering",
      "Harvest",
      "Care guide",
      "Crop picker",
    ];
    const months =
      "January February March April May June July August September October November December".split(
        " ",
      );
    const btn = (label, cmd, hot = false) =>
      '<button type="button" data-g="' +
      cmd +
      '" class="' +
      (hot ? "hot" : "") +
      '">' +
      label +
      "</button>";
    const row = (s) => '<div class="grow">' + s + "</div>",
      grid = (s) => '<div class="ggrid">' + s + "</div>";
    const box = (title, body, cls = "") =>
      '<article class="' +
      cls +
      '"><h3>' +
      title +
      "</h3>" +
      body +
      "</article>";
    const detail = (k, v) => "<p><b>" + k + "</b> " + v + "</p>";
    const names = [
      "Planting",
      "Soil & drainage",
      "Feeding",
      "Water",
      "Harvest",
      "Local tip",
    ];
    const guide = (c) =>
      c
        .slice(7)
        .map((v, i) => detail(names[i], v))
        .join("");
    const name = (c) => c[0] + " " + c[1],
      day = () => board?.day || today();
    function windowFor(c, s) {
      return fmt(s, c[4] * 7) + " – " + fmt(s, c[5] * 7);
    }
    let category = "All",
      scope = "All crops",
      sun = 0,
      search = "";
    function picker() {
      const active = board?.plants.filter((p) => !p.finish) || [],
        saved = board?.saved || [];
      const opts = (vals, sel) =>
        vals
          .map(
            (x) =>
              "<option " +
              (x === sel ? "selected" : "") +
              ">" +
              x +
              "</option>",
          )
          .join("");
      const season = +day().slice(5, 7);
      const list = crops
        .map((c, i) => ({
          c,
          i,
          type: i >= 22 ? "Herbs" : i >= 7 && i <= 11 ? "Fruit" : "Vegetables",
          live: active.filter((p) => p.crop === i).length,
          ok: c[3].includes(season),
          star: saved.includes(i),
        }))
        .filter(
          ({ c, type, live, ok, star }) =>
            (category === "All" || category === type) &&
            (!sun || parseInt(c[6]) <= sun) &&
            c[1].toLowerCase().includes(search.trim().toLowerCase()) &&
            (scope === "All crops" ||
              (scope === "Plant now" && ok) ||
              (scope === "Shortlist" && star) ||
              (scope === "Growing" && live)),
        )
        .sort(
          (a, b) => Number(b.ok) - Number(a.ok) || a.c[1].localeCompare(b.c[1]),
        );
      return (
        '<div class="gfilters"><label>Find a crop<input id="gSearch" type="search" placeholder="Search 24 crops" value="' +
        esc(search) +
        '"></label><label>Category<select id="gCat">' +
        opts(["All", "Vegetables", "Fruit", "Herbs"], category) +
        '</select></label><label>Available sun<select id="gSun">' +
        [0, 4, 6, 8]
          .map(
            (h) =>
              '<option value="' +
              h +
              '" ' +
              (h === sun ? "selected" : "") +
              ">" +
              (h ? h + " hours" : "Any") +
              "</option>",
          )
          .join("") +
        "</select></label></div>" +
        row(
          ["All crops", "Plant now", "Shortlist", "Growing"]
            .map((x, j) =>
              btn(
                x +
                  (j === 2
                    ? " · " + saved.length
                    : j === 3
                      ? " · " + new Set(active.map((p) => p.crop)).size
                      : ""),
                "scope " + j,
                scope === x,
              ),
            )
            .join("") + btn("Clear filters", "reset"),
        ) +
        "<p>" +
        list.length +
        " of " +
        crops.length +
        " crops · Shortlist saves ideas. Start tracking to record a planting.</p>" +
        (list.length
          ? grid(
              list
                .map(({ c, i, type, live, ok, star }) =>
                  box(
                    name(c),
                    "<small>" +
                      type +
                      " · " +
                      (ok ? "PLANT NOW" : "OUT OF SEASON") +
                      "</small>" +
                      detail("Plant", c[2]) +
                      detail("Sun", c[6] + " daily") +
                      detail("First pick", c[4] + "–" + c[5] + " weeks") +
                      "<details><summary>Growing guide</summary>" +
                      guide(c) +
                      '</details><label class="gcheck"><input type="checkbox" data-save="' +
                      i +
                      '" ' +
                      (star ? "checked " : "") +
                      (!board ? "disabled" : "") +
                      "> Shortlist</label>" +
                      (live > 1
                        ? "<p>Tracking " +
                          live +
                          " batches. Finish individual batches in My garden.</p>"
                        : '<label class="gcheck"><input type="checkbox" data-track="' +
                          i +
                          '" ' +
                          (live ? "checked " : "") +
                          (!board ? "disabled" : "") +
                          "> " +
                          (live
                            ? "Tracking · untick to finish"
                            : "Track this crop") +
                          "</label>") +
                      row(
                        (live ? btn("Growing · " + live, "tab 1", true) : "") +
                          btn(
                            live ? "＋ Another batch" : "＋ Start tracking",
                            "add " + i,
                            !live,
                          ),
                      ),
                    ok ? "in" : "",
                  ),
                )
                .join(""),
            )
          : "<p>No matches. Clear filters to explore all crops.</p>")
      );
    }
    root.oninput = (e) => {
      if (e.target.id !== "gSearch") return;
      search = e.target.value;
      const pos = e.target.selectionStart;
      draw();
      $("gSearch").focus({ preventScroll: true });
      $("gSearch").setSelectionRange(pos, pos);
    };
    root.onchange = async (e) => {
      const el = e.target;
      if (el.dataset.track !== undefined) {
        const i = +el.dataset.track,
          on = el.checked;
        el.checked = !on;
        if (on) return add(i);
        const index = board.plants.findIndex((p) => !p.finish && p.crop === i);
        if (
          index >= 0 &&
          confirm("Finish " + crops[i][1] + "? This keeps the journal.")
        )
          await sync({ action: "finish", index });
        return;
      }
      if (el.dataset.save !== undefined) {
        const on = el.checked;
        el.checked = !on;
        if (busy) {
          error = "Sync in progress. Please retry.";
          draw();
          return;
        }
        await sync({ action: on ? "save" : "unsave", crop: +el.dataset.save });
        return;
      }
      if (el.id === "gCat") category = el.value;
      else if (el.id === "gSun") sun = +el.value;
      else return;
      draw();
    };

    function plantCards() {
      const s =
        String(+day().slice(0, 4) + (month < +day().slice(5, 7) ? 1 : 0)) +
        "-" +
        String(month).padStart(2, "0") +
        "-01";
      return (
        row(
          months
            .map((m, i) =>
              btn(m.slice(0, 3), "month " + (i + 1), month === i + 1),
            )
            .join("") + btn("This month", "now"),
        ) +
        "<h2>" +
        months[month - 1] +
        " " +
        s.slice(0, 4) +
        "</h2><p>Green cards suit this month. First harvest assumes planting on " +
        fmt(s) +
        ".</p>" +
        grid(
          crops
            .map((c, i) => ({ c, i, ok: c[3].includes(month) }))
            .sort((a, b) => b.ok - a.ok)
            .map(({ c, i, ok }) =>
              box(
                name(c),
                "<small>" +
                  (ok ? "GOOD TO SOW" : "WAIT FOR WINDOW") +
                  "</small>" +
                  detail("Plant", c[2]) +
                  detail("Sun", c[6] + " direct daily") +
                  detail("First pick", c[4] + "–" + c[5] + " weeks") +
                  (ok ? detail("Estimate", windowFor(c, s)) : "") +
                  "<details><summary>Growing guide</summary>" +
                  guide(c) +
                  "</details>" +
                  btn("＋ Log planting", "add " + i, ok),
                ok ? "in" : "",
              ),
            )
            .join(""),
        )
      );
    }
    const actions = {
      water: "Watered",
      feed: "Fed",
      pick: "Picked",
      finish: "Finished",
    };
    function journal(p, i) {
      const c = crops[p.crop],
        age = Math.round((date(day()) - date(p.start)) / 86400000),
        lo = c[4] * 7,
        hi = c[5] * 7;
      const status =
        age < lo
          ? lo - age + " days until first check"
          : age <= hi
            ? "Check for ripeness"
            : "Past estimate · inspect crop";
      const buttons = (keys) =>
        row(
          keys
            .map((k) =>
              p[k] === day()
                ? "<small>" + actions[k] + " today</small>"
                : btn(actions[k], k + " " + i),
            )
            .join(""),
        );
      const header = name(c) + (p.name ? " · " + esc(p.name) : "");
      const meta = "<small>" + esc(p.place) + " · " + fmt(p.start) + "</small>";
      if (tab === 2)
        return box(
          header,
          meta +
            "<h4>" +
            esc(p.tip) +
            "</h4>" +
            detail("Moisture", c[10]) +
            detail("Last watered", p.water ? fmt(p.water) : "No entry") +
            buttons(["water"]),
        );
      return box(
        header,
        meta +
          (p.finish
            ? detail("Finished", fmt(p.finish))
            : "<h4>" +
              status +
              '</h4><progress max="' +
              hi +
              '" value="' +
              age +
              '"></progress>' +
              detail("First harvest", windowFor(c, p.start)) +
              (tab === 3
                ? detail("Look for", c[11])
                : detail("Today", p.tip) + detail("Feed", c[9])) +
              buttons(
                tab === 3
                  ? ["pick", "finish"]
                  : ["water", "feed", "pick", "finish"],
              )) +
          "<details><summary>Journal · " +
          p.events.length +
          " entries</summary>" +
          p.events
            .slice()
            .reverse()
            .map(([k, d]) => detail(fmt(d), actions[k]))
            .join("") +
          row(
            (p.events.length ? btn("Undo last", "undo " + i) : "") +
              btn("Delete planting", "remove " + i),
          ) +
          "</details>",
      );
    }
    function draw() {
      for (const b of root.querySelectorAll('[data-g^="tab "]')) {
        const selected = b.dataset.g === "tab " + tab;
        b.classList.toggle("hot", selected);
        b.setAttribute("aria-pressed", String(selected));
      }
      let html =
        '<p role="status">' +
        esc(
          error ||
            (demo
              ? "Example data"
              : board
                ? "Saved to your account"
                : "Connecting to Home Assistant…"),
        ) +
        "</p>";
      const plants = board?.plants || [],
        count = plants.filter((p) => !p.finish).length;
      if (board)
        html +=
          '<div class="gbanner"><div><small>GARDEN &nbsp; / &nbsp; ' +
          fmt(day()) +
          "</small><h2>" +
          count +
          " growing · " +
          plants.filter((p) => !p.finish && p.water !== day()).length +
          " to check</h2></div><div><b>" +
          esc(board.weather.label) +
          "</b><br>" +
          (board.weather.wait
            ? "Rain expected · check exposed beds later"
            : "Check moisture before watering") +
          "</div></div>";
      if (tab === 5) html += picker();
      else if (tab === 0) html += plantCards();
      else if (tab === 4)
        html += grid(
          crops
            .map((c) =>
              box(
                name(c),
                detail("Plant", c[2]) + detail("Direct sun", c[6]) + guide(c),
              ),
            )
            .join(""),
        );
      else {
        if (tab === 2)
          html += box(
            "Morning check",
            "<p>Check moisture at root level before watering. Check pots and new plantings separately.</p>",
          );
        if (tab === 1)
          html +=
            "<p>Finish a planting to archive its journal. Undo the last entry to resume.</p>" +
            row(
              btn("＋ Choose a crop", "tab 5", true) +
                btn("＋ Log planting", "add 0"),
            );
        if (!count)
          html += "<p>No active plantings. Log a crop under What to plant.</p>";
        html += grid(
          plants.map((p, i) => (!p.finish ? journal(p, i) : "")).join(""),
        );
        if (tab === 1 && plants.some((p) => p.finish))
          html +=
            "<h2>Finished</h2>" +
            grid(
              plants.map((p, i) => (p.finish ? journal(p, i) : "")).join(""),
            );
      }
      $("plantResults").innerHTML =
        html +
        "<footer>Example seasonal guide · Weeks from seed, seed potato or the planting material in the guide. Adjust for variety, frost and heat. Follow fertiliser label rates.</footer>";
    }
    const dialog = $("gardenForm");
    function add(i) {
      dialog.innerHTML =
        '<form><h2>Log planting</h2><label>Crop<select name="crop">' +
        crops
          .map(
            (c, j) =>
              '<option value="' +
              j +
              '" ' +
              (i === j ? "selected" : "") +
              ">" +
              name(c) +
              "</option>",
          )
          .join("") +
        '</select></label><label>Sown or planted on<input name="start" type="date" min="2000-01-01" max="' +
        day() +
        '" value="' +
        day() +
        '" required></label><label>Growing in<select name="place"><option>Open bed</option><option>Pot</option><option>Covered bed</option></select></label><label>Label (optional)<input name="name" maxlength="36" placeholder="e.g. North planter"></label><p id="gEstimate"></p><button class="hot">Save planting</button> <button type="button">Cancel</button></form>';
      const f = dialog.firstChild;
      f.lastChild.onclick = () => dialog.close();
      f.oninput = () => {
        const c = crops[f.elements.crop.value],
          s = f.elements.start.value;
        $("gEstimate").textContent =
          s && f.elements.start.validity.valid
            ? (c[3].includes(+s.slice(5, 7))
                ? ""
                : "Outside typical season. ") +
              "First pick " +
              windowFor(c, s)
            : "Choose a valid past date or today.";
      };
      f.oninput();
      f.onsubmit = async (e) => {
        e.preventDefault();
        const v = Object.fromEntries(new FormData(f));
        v.crop = +v.crop;
        if (await sync({ action: "add", ...v })) dialog.close();
        else $("gEstimate").textContent = error || "Please retry.";
      };
      dialog.showModal();
    }
    function applyEntry({ action: k, index: i, ...v }) {
      const d = day(),
        p = board.plants[i];
      if (k === "save") board.saved.push(v.crop);
      else if (k === "unsave")
        board.saved = board.saved.filter((n) => n !== v.crop);
      else if (k === "add")
        board.plants.push({
          ...v,
          events: [],
          water: "",
          feed: "",
          pick: "",
          finish: "",
        });
      else if (k === "remove") board.plants.splice(i, 1);
      else if (k === "undo") {
        let [a, , old] = p.events.pop();
        p[a] = old;
      } else if (k) {
        p.events.push([k, d, p[k]]);
        p[k] = d;
      }
      board.plants.forEach(
        (p) =>
          (p.tip =
            p.water === d
              ? "Watered today"
              : p.place === "Open bed" &&
                  date(d) - date(p.start) >= 14 * 86400000
                ? "Wait if moist. Check again after rain."
                : "Check soil now."),
      );
      board.version++;
    }
    async function sync(fields = {}) {
      if (busy) return false;
      busy = true;
      const token = generation;
      try {
        if (!A.ha.on) throw Error("Disconnected");
        const key = "orbit_garden";
        const { value } = await A.haCall({
          type: "frontend/get_user_data",
          key,
        });
        if (token !== generation) return false;
        const next = value || { version: 0, saved: [], plants: [] };
        if (fields.action && (!board || board.version !== next.version))
          throw Error("Refresh the journal before editing.");
        if (
          !fields.action &&
          board?.version === next.version &&
          board.day === today() &&
          !error
        )
          return true;
        board = {
          ...next,
          day: today(),
          weather: { label: "Garden journal", wait: false },
        };
        if (fields.action) {
          const previous = structuredClone(board);
          applyEntry(fields);
          try {
            await A.haCall({
              type: "frontend/set_user_data",
              key,
              value: board,
            });
          } catch (e) {
            board = previous;
            throw e;
          }
        }
        error = "";
        if (fields.action === "add") tab = 1;
        draw();
        return true;
      } catch (e) {
        error =
          (e.message || "Garden sync failed.") +
          " Check connection and retry after refresh.";
        draw();
        return false;
      } finally {
        busy = false;
      }
    }
    root.onclick = (e) => {
      const b = e.target.closest("[data-g]");
      if (!b) return;
      const [cmd, arg] = b.dataset.g.split(" "),
        i = +arg;
      if (cmd === "scope")
        scope = ["All crops", "Plant now", "Shortlist", "Growing"][i];
      else if (cmd === "reset") {
        scope = "All crops";
        category = "All";
        sun = 0;
        search = "";
      } else if (cmd === "tab") tab = i;
      else if (cmd === "month") month = i;
      else if (cmd === "now") month = +day().slice(5, 7);
      else if (cmd === "add") return add(i);
      else {
        if (
          cmd === "remove" &&
          !confirm("Permanently delete this planting and journal?")
        )
          return;
        if (
          cmd === "finish" &&
          !confirm("Move to Finished and stop reminders for this planting?")
        )
          return;
        return sync({ action: cmd, index: i });
      }
      draw();
    };
    {
      A.onShow.push((v) => {
        if (v === "garden") {
          draw();
          sync();
        } else dialog.close();
      });
      A.onDisconnected.push(() => {
        generation++;
        board = null;
        dialog.close();
        draw();
      });
      A.onConnected.push(() => {
        if (!root.hidden) sync();
      });
      setInterval(() => {
        if (
          !root.hidden &&
          !document.hidden &&
          !dialog.open &&
          document.activeElement?.id !== "gSearch"
        )
          sync();
      }, 15000);
    }
  })();
}
