import { chromium } from "playwright-core";

import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const failed = [];
try {
  const p = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  p.on("pageerror", (e) => failed.push(e.stack?.slice(0, 170) || e.message));
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 220));
  });
  const shell = `<style>*{margin:0}iframe{width:100vw;height:100vh;border:none}</style><home-assistant></home-assistant><script>
window.calls=[];const ts=Date.now()/1000, a={}, listeners={}
const set=(id,s,attrs={})=>a[id]={s,a:attrs,c:'id',lc:ts}
set('calendar.example','off',{supported_features:7})
set('sun.sun','above_horizon',{next_setting:new Date().toISOString()})
for(const id of ['one','two','three','four'])set('light.example_'+id,'on')
set('camera.example','idle')
document.querySelector('home-assistant').hass={auth:{accessToken:'mock'},user:{id:'qa'},connection:{haVersion:'2026.6.2',connected:true,
 addEventListener(k,f){(listeners[k]??=[]).push(f)},removeEventListener(){},
 async subscribeMessage(f,m){calls.push(m);if(m.type==='subscribe_entities'){window.push=f;setTimeout(()=>f({a}),20)}
 if(m.type==='assist_pipeline/run')setTimeout(()=>f({type:'intent-end',data:{intent_output:{response:{speech:{plain:{speech:'Sample answer'}}}}}}),40)
 return async()=>{}},
 async sendMessagePromise(m){calls.push(m)
 if(m.type==='history/history_during_period')return Object.fromEntries(m.entity_ids.map(id=>[id,[{lu:ts-600,s:'on'},{lu:ts-100,s:'off'}]]))
 if(m.type==='frontend/get_user_data'&&m.key==='orbit_garden')return {value:window.garden||null}
 if(m.type==='frontend/set_user_data'&&m.key==='orbit_garden'){window.garden=structuredClone(m.value);return {}}
 if(m.type==='family_hub/board')return {members:['Sample'],version:1,data:{stars:{},rewards:[],history:[],shopping:[],chores:[],meals:{metadata:{recipes:[]},'2099-01-01|Dinner':'Test dinner'}}}
 if(m.type==='assist_pipeline/pipeline/list')return {pipelines:[{name:'Jarvis',id:'qa'}]}
 return {value:{cameras:['camera.example'],items:[]}}
 }}}
window.disconnect=()=>{document.querySelector('home-assistant').hass.connection.connected=false;listeners.disconnected.forEach(f=>f())}
</script><iframe src="/local/orbit-v2/index.html"></iframe>`;
  await p.route("**/*", async (r) => {
    const path = new URL(r.request().url()).pathname;
    if (path === "/")
      return r.fulfill({ contentType: "text/html", body: shell });
    if (path.startsWith("/local/orbit-v2/"))
      return r.fulfill({ path: "dist/" + path.slice(16) });
    if (path.startsWith("/api/calendars/")) return r.fulfill({ json: [] });
    if (path.startsWith("/local/orbit/assets/"))
      return r.fulfill({
        path: "../dashboard/assets/" + path.split("/").pop(),
      });
    failed.push("Unexpected request " + path);
    return r.abort();
  });
  p.setDefaultTimeout(4000);
  await p.goto("http://localhost/");
  const frame = p.frames()[1],
    l = (s) => frame.locator(s);
  await l(".status.live").waitFor();
  assert.equal(await l(".pin").count(), 4);
  assert(await l("[role=switch]").first().isEnabled());
  assert.match(await l(".lighting").innerText(), /24 W/);
  await p.evaluate(() =>
    window.push({ c: { "light.example_one": { "+": { s: "off" } } } }),
  );
  await l(".lighting .badge").filter({ hasText: "16 W" }).waitFor();
  for (let width of [320, 360, 390, 430, 720, 844, 1024, 1280, 1440, 2100]) {
    await p.setViewportSize({ width, height: width === 844 ? 390 : 860 });
    for (let i = 0; i < 6; i++) {
      await l(".actions button").last().click();
      await l("dialog .choices button").nth(i).click();
      await l("dialog .accent").click();
      const issues = await frame.evaluate(() => {
        const all = (s) => [...document.querySelectorAll(s)],
          tiles = all(".stat"),
          bad = [];
        if (document.documentElement.scrollWidth > innerWidth + 1)
          bad.push("overflow " + document.documentElement.scrollWidth);
        if (
          tiles.length !== 4 ||
          tiles.some(
            (el) =>
              el.getBoundingClientRect().width < 90 ||
              !el.innerText.trim() ||
              !el.clientHeight,
          )
        )
          bad.push("tiles");
        const boxes = all(".scene,.lighting,.solar,.stat,.ask,.air").map((el) =>
          el.getBoundingClientRect(),
        );
        if (
          boxes.some((a, i) =>
            boxes
              .slice(i + 1)
              .some(
                (b) =>
                  Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 &&
                  Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2,
              ),
          )
        )
          bad.push("overlap");
        if (
          all("nav button").filter((b) => b.offsetWidth).length !==
          (innerWidth <= 980 ? 5 : 10)
        )
          bad.push("nav");
        return bad;
      });
      if (issues.length) failed.push([width, i, issues]);
    }
  }
  console.log("60 layouts", failed.slice(0, 8));
  await p.setViewportSize({ width: 390, height: 820 });
  for (let name of [
    "Family",
    "Garden",
    "Contents",
    "Budget",
    "Energy",
    "Jarvis",
    "Servers",
    "Cameras",
    "Settings",
    "House",
  ]) {
    const tab = l("nav button").getByText(name, { exact: true });
    if (await tab.isVisible()) await tab.click();
    else {
      await l(".more").click();
      await l("dialog button").getByText(name, { exact: true }).click();
    }
    await p.waitForTimeout(110);
    if (name === "Family") {
      const hub = l(".nativePanel");
      await hub.locator("#hStatus").filter({ hasText: "Synced" }).waitFor();
      assert.equal(await hub.locator("#hTabs button").count(), 7);
      for (const width of [320, 390, 820, 1440]) {
        await p.setViewportSize({ width, height: 860 });
        for (const t of [
          "Calendar",
          "Chores",
          "Rewards",
          "Meals",
          "Cookbook",
          "Shopping",
          "Today",
        ]) {
          await hub
            .locator("#hTabs button")
            .getByText(t, { exact: true })
            .click();
          const extra = await hub
            .locator(".surface")
            .evaluate((el) => el.scrollWidth - el.clientWidth);
          if (extra > 1) failed.push([width, t, extra]);
          if (t === "Calendar") {
            await hub.locator("#cAdd").click();
            await hub.locator("#cEditor").waitFor();
            await hub.locator("#cClose").click();
          }
        }
      }
      await p.setViewportSize({ width: 390, height: 820 });
      console.log("Family tabs checked", failed.slice(0, 4));
    }
    assert.equal(
      await l(".app").evaluate((el) => el.scrollWidth <= innerWidth + 1),
      true,
      name,
    );
    assert(
      !(await l(".app > main")
        .innerText()
        .then((s) => s.includes("could not load"))),
      name,
    );
  }
  assert(
    !(await p.evaluate(() =>
      calls.some((x) =>
        ["call_service", "assist_pipeline/run"].includes(x.type),
      ),
    )),
  );
  assert.equal(await l("iframe").count(), 0);
  assert.equal(
    await p.evaluate(
      () =>
        calls.filter((x) => x.type === "history/history_during_period").length,
    ),
    1,
  );
  await l("[role=switch]").first().click();
  assert.equal(
    await p.evaluate(
      () =>
        calls.find((x) => x.type === "call_service").service_data.entity_id
          .length,
    ),
    2,
  );
  {
    await p.setViewportSize({ width: 1300, height: 800 });
    for (const name of ["Garden", "Contents", "Cameras"]) {
      await l("nav").getByText(name, { exact: true }).click();
      await l(
        {
          Garden: "#garden .grow",
          Contents: "#invAdd",
          Cameras: "#cw40 .cwgrid",
        }[name],
      )
        .first()
        .waitFor({ state: "attached" });
      assert.equal(await l("iframe").count(), 0);
    }
  }
  await l("nav").getByText("Jarvis").click();
  await l("form input").fill("Hello");
  await l("form button").click();
  await l(".reply").filter({ hasText: "Sample answer" }).waitFor();
  await p.evaluate(() => disconnect());
  await l(".status").filter({ hasText: "Offline" }).waitFor();
  assert(await l("[role=switch]").first().isDisabled());
  assert.deepEqual(failed, []);
  console.log(
    "Navigation, data updates, history deduplication, group command, Assist and offline checks passed",
  );
} finally {
  await browser.close();
}
