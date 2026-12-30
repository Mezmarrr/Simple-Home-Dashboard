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
      preview = !!A.wallPreview,
      root = document.getElementById("cameras");
    const el = (t, c = "", s = "") => {
      let n = document.createElement(t);
      n.className = c;
      n.textContent = s;
      return n;
    };
    const button = (s, fn, c = "") => {
      let b = el("button", c, s);
      b.type = "button";
      b.onclick = fn;
      return b;
    };
    const byId = (id) => document.getElementById(id),
      wall = byId("cw40"),
      grid = wall.querySelector(".cwgrid"),
      meter = byId("meter"),
      notice = wall.querySelector(".cwnote"),
      tiles = new Map();
    const minutes = Number(A.config.cameraMinutes) || 5;
    let active = false,
      extra = "",
      stills = 0;
    const watch = byId("continuous"),
      size = byId("columns");
    for (const n of [0, 1, 2, 3, 4])
      size.add(new Option(n ? n + " across" : "Auto grid", String(n)));
    function fit() {
      const full = wall.classList.contains("cwfocus"),
        n = tiles.size;
      grid.style.gridTemplateColumns = +size.value
        ? "repeat(" + size.value + ",minmax(0,1fr))"
        : "";
      grid.style.gridTemplateRows = "";
      if (!full || !n || innerWidth <= 680) return;
      const width = wall.clientWidth - 24,
        height = wall.clientHeight - 110;
      let best = 0,
        columns = +size.value || 1;
      if (!+size.value)
        for (
          let i = 1;
          i <= Math.min(n, Math.max(1, Math.floor(width / 235)));
          i++
        ) {
          const w = (width + 12) / i - 12,
            h = (height + 12) / Math.ceil(n / i) - 70,
            score = Math.min(w, (h * 16) / 9);
          if (score > best) {
            best = score;
            columns = i;
          }
        }
      grid.style.gridTemplateColumns = "repeat(" + columns + ",minmax(0,1fr))";
      grid.style.gridTemplateRows =
        "repeat(" + Math.ceil(n / columns) + ", minmax(195px,1fr))";
    }
    listen(globalThis, "resize", fit);
    size.onchange = fit;
    byId("play").onclick = () => {
      let i = 0;
      for (const t of tiles.values())
        if (!t.running && !t.unavailable) t.start(i++ * 650);
    };
    function halt() {
      stills++;
      for (const t of tiles.values()) t.stop();
    }
    byId("stop").onclick = halt;
    const expand = byId("expand");
    expand.onclick = () => {
      wall.classList.toggle("cwfocus");
      expand.textContent = wall.classList.contains("cwfocus")
        ? "Exit wall"
        : "Wall mode";
      fit();
    };
    function normal() {
      wall.classList.remove("cwfocus");
      expand.textContent = "Wall mode";
      fit();
      for (const t of tiles.values()) t.card.classList.remove("cwlarge");
    }
    listen(globalThis.document, "keydown", (e) => {
      if (e.key === "Escape") normal();
    });
    const snaps = byId("refresh");
    snaps.onclick = async () => {
      if (snaps.disabled) return;
      snaps.disabled = true;
      const seq = ++stills;
      try {
        await Promise.allSettled(
          [...tiles.values()]
            .filter((t) => !t.running && !t.unavailable)
            .map((t) => t.still(seq)),
        );
      } finally {
        snaps.disabled = false;
      }
    };
    function count() {
      const all = [...tiles.values()];
      meter.textContent =
        all.filter((t) => t.live).length +
        " / " +
        all.length +
        (preview ? " simulated" : " live");
      byId("play").disabled = !all.some((t) => !t.running && !t.unavailable);
      byId("stop").disabled = !all.some((t) => t.running);
      notice.textContent = !all.length
        ? H.on
          ? "Add camera entities in the dashboard settings file."
          : "Connect to Home Assistant to see cameras."
        : (watch.checked
            ? "Continuous until stopped or hidden."
            : "Auto-stop after " + minutes + " min per feed.") +
          " " +
          (preview
            ? "Illustrated test feeds only."
            : "Live video and stills can wake battery cameras.");
    }
    watch.onchange = () => {
      for (const t of tiles.values()) t.limit();
      count();
    };
    class Tile {
      constructor(id) {
        this.id = id;
        this.gen = 0;
        this.running = false;
        this.live = false;
        this.previewGen = 0;
        const name = H.states[id]?.attributes?.friendly_name || id;
        this.card = el("article", "cwcard");
        this.screen = el("div", "cwscreen");
        this.status = el("span", "cwstatus");
        this.name = el("strong", "", name);
        this.cover = el("img", "cwcover");
        this.cover.alt = "";
        this.cover.hidden = true;
        this.media = el("div", "cwmedia");
        this.play = button("▶", () => this.start(), "cwplay");
        this.play.setAttribute("aria-label", "Play " + name);
        this.stopBtn = button("■ Stop", () => this.stop());
        this.stopBtn.setAttribute("aria-label", "Stop " + name);
        this.sound = button("Unmute", () => {
          if (this.video) {
            this.video.muted = !this.video.muted;
            this.sound.textContent = this.video.muted ? "Unmute" : "Mute";
            this.video.play().catch(() => {});
          }
        });
        const zoom = button("⛶", () => {
          this.card.classList.toggle("cwlarge");
        });
        zoom.setAttribute("aria-label", "Expand or shrink " + name);
        const foot = el("div", "cwfoot");
        foot.append(this.name, this.sound, this.stopBtn, zoom);
        this.screen.append(this.cover, this.media, this.play, this.status);
        this.card.append(this.screen, foot);
        grid.append(this.card);
        this.stop();
      }
      state(s, live = false) {
        this.live = live;
        this.status.textContent = s;
        this.card.classList.toggle("cwlive", live);
        this.play.hidden = this.running || this.unavailable;
        this.stopBtn.hidden = !this.running;
        count();
      }
      limit() {
        clearTimeout(this.idle);
        if (this.running && !watch.checked)
          this.idle = setTimeout(
            () => this.stop("Time limit"),
            minutes * 60000,
          );
      }
      clean() {
        ++this.gen;
        clearTimeout(this.timer);
        clearTimeout(this.queue);
        clearInterval(this.monitor);
        if (this.unsub) {
          try {
            this.unsub();
          } catch {}
          this.unsub = null;
        }
        if (this.pc) {
          this.pc.ontrack =
            this.pc.onicecandidate =
            this.pc.oniceconnectionstatechange =
              null;
          this.pc.close();
          this.pc = null;
        }
        if (this.video) {
          this.video.onplaying = null;
          this.video.pause();
          this.video.srcObject?.getTracks().forEach((t) => t.stop());
          this.video.srcObject = null;
          this.video = null;
        }
        if (this.image) {
          this.image.onload = this.image.onerror = null;
          this.image.removeAttribute("src");
          this.image = null;
        }
        this.media.replaceChildren();
        this.sound.hidden = true;
        this.sound.textContent = "Unmute";
      }
      stop(s) {
        this.previewGen++;
        this.running = false;
        this.clean();
        clearTimeout(this.idle);
        this.state(
          this.unavailable
            ? "Unavailable"
            : s || (!this.cover.hidden ? "Still image" : "Standby"),
        );
      }
      async still(seq) {
        const gen = ++this.previewGen;
        this.state("Loading still");
        try {
          const r = await A.haCall({
            type: "auth/sign_path",
            path: "/api/camera_proxy/" + this.id,
            expires: 60,
          });
          if (seq !== stills || gen !== this.previewGen) return;
          const im = new Image();
          im.src = H.url + r.path;
          await Promise.race([
            im.decode(),
            new Promise((_, reject) => setTimeout(reject, 15000)),
          ]);
          if (seq !== stills || gen !== this.previewGen) return;
          this.cover.src = im.src;
          this.cover.hidden = false;
          this.state("Still · " + new Date().toLocaleTimeString());
        } catch {
          if (gen === this.previewGen && seq === stills)
            this.state("Still unavailable");
        }
      }
      start(delay = 0) {
        if (
          !active ||
          !H.on ||
          document.hidden ||
          this.running ||
          this.unavailable
        )
          return;
        this.running = true;
        this.previewGen++;
        this.cover.hidden = true;
        this.failures = 0;
        this.limit();
        this.connect(delay);
      }
      connect(delay) {
        this.clean();
        const gen = this.gen;
        this.state(
          this.failures ? "Retrying…" : delay ? "Queued" : "Connecting…",
        );
        this.queue = setTimeout(() => {
          if (gen !== this.gen) return;
          this.state("Connecting…");
          if (preview) {
            this.monitor = A.wallPreview(this);
            this.state("Demo", true);
            return;
          }
          this.timer = setTimeout(() => this.fallback(gen), 30000);
          this.rtc(gen).catch(() => this.fallback(gen));
        }, delay);
      }
      fail(gen) {
        if (gen !== this.gen) return;
        if (++this.failures <= 2) this.connect(4000 * this.failures);
        else this.stop("Offline · retry");
      }
      async fallback(old) {
        if (old !== this.gen) return;
        this.clean();
        const gen = this.gen;
        this.state("Opening basic stream…");
        this.timer = setTimeout(() => this.fail(gen), 30000);
        try {
          const r = await A.haCall({
            type: "auth/sign_path",
            path: "/api/camera_proxy_stream/" + this.id,
            expires: 300,
          });
          if (gen !== this.gen) return;
          const im = (this.image = el("img"));
          im.alt = "";
          this.media.append(im);
          im.onerror = () => this.fail(gen);
          im.onload = () => {
            if (this.gen === gen && !this.live) {
              clearTimeout(this.timer);
              this.state("Basic stream", true);
            }
          };
          im.src = H.url + r.path;
        } catch {
          this.fail(gen);
        }
      }
      async rtc(gen) {
        if (!window.RTCPeerConnection) throw Error();
        const id = this.id,
          cfg = await A.haCall({
            type: "camera/webrtc/get_client_config",
            entity_id: id,
          });
        if (gen !== this.gen) return;
        const pc = (this.pc = new RTCPeerConnection(cfg.configuration)),
          stream = new MediaStream(),
          v = (this.video = el("video"));
        v.autoplay = true;
        v.muted = true;
        v.playsInline = true;
        v.srcObject = stream;
        this.media.append(v);
        let session,
          remote = false,
          last = -1,
          stale = 0;
        const local = [],
          pending = [];
        const send = (c) =>
          A.haCall({
            type: "camera/webrtc/candidate",
            entity_id: id,
            session_id: session,
            candidate: c,
          }).catch(() => {});
        const accept = (c) => pc.addIceCandidate(c).catch(() => {});
        const fallback = () => this.fallback(gen);
        if (cfg.dataChannel) pc.createDataChannel(cfg.dataChannel);
        v.onplaying = v.onresize = () => {
          if (
            gen !== this.gen ||
            v.paused ||
            !stream.getVideoTracks().length ||
            this.live
          )
            return;
          clearTimeout(this.timer);
          this.state("Live", true);
          this.monitor = setInterval(() => {
            const current =
              v.getVideoPlaybackQuality?.().totalVideoFrames || v.currentTime;
            stale = current === last ? stale + 1 : 0;
            last = current;
            if (stale >= 5) fallback();
          }, 5000);
        };
        pc.ontrack = (e) => {
          if (gen !== this.gen) return;
          stream.addTrack(e.track);
          if (e.track.kind === "audio") this.sound.hidden = false;
          else e.track.onended = fallback;
          v.play().catch(() => {});
        };
        pc.onicecandidate = (e) => {
          if (gen === this.gen && e.candidate?.candidate) {
            const c = e.candidate.toJSON();
            if (session) send(c);
            else local.push(c);
          }
        };
        pc.oniceconnectionstatechange = () => {
          if (pc.iceConnectionState === "failed") fallback();
        };
        pc.addTransceiver("audio", { direction: "recvonly" });
        pc.addTransceiver("video", { direction: "recvonly" });
        const offer = await pc.createOffer();
        if (gen !== this.gen) return;
        await pc.setLocalDescription(offer);
        if (gen !== this.gen) return;
        const unsub = await A.wallSubscribe(
          { type: "camera/webrtc/offer", entity_id: id, offer: offer.sdp },
          (ev) => {
            if (gen !== this.gen) return;
            if (ev.type === "session") {
              session = ev.session_id;
              local.splice(0).forEach(send);
            }
            if (ev.type === "answer")
              pc.setRemoteDescription({ type: "answer", sdp: ev.answer })
                .then(() => {
                  if (gen === this.gen) {
                    remote = true;
                    pending.splice(0).forEach(accept);
                  }
                })
                .catch(fallback);
            if (ev.type === "candidate" && ev.candidate) {
              let c = ev.candidate;
              if (c.sdpMid == null && c.sdpMLineIndex == null)
                c = { candidate: c.candidate || c, sdpMid: "0" };
              if (remote) accept(c);
              else pending.push(c);
            }
            if (ev.type === "error") fallback();
          },
        );
        if (gen !== this.gen) {
          try {
            unsub();
          } catch {}
        } else this.unsub = unsub;
      }
    }
    function refresh() {
      const ids = new Set(H.on ? A.wallIds() : []);
      if (extra && H.states[extra]) ids.add(extra);
      for (const [id, t] of tiles)
        if (!ids.has(id)) {
          t.stop();
          t.card.remove();
          tiles.delete(id);
        }
      for (const id of ids) {
        if (!tiles.has(id)) tiles.set(id, new Tile(id));
        const t = tiles.get(id),
          bad = H.states[id]?.state === "unavailable";
        if (!!t.unavailable !== bad) {
          t.unavailable = bad;
          t.stop();
        }
      }
      count();
      fit();
    }
    A.onShow.push((view) => {
      active = view === "cameras";
      if (!active) {
        extra = "";
        normal();
        halt();
      } else refresh();
    });
    A.openCamera = (id) => {
      if (!H.on || !H.states[id]) return;
      extra = id;
      A.show("cameras");
      refresh();
      const t = tiles.get(id);
      t?.start();
      t?.card.scrollIntoView({ block: "nearest" });
    };
    A.onDisconnected.push(() => {
      halt();
      extra = "";
      for (const t of tiles.values()) t.card.remove();
      tiles.clear();
      count();
    });
    A.onConnected.push(() => {
      if (active) refresh();
    });
    A.onState.push((id) => {
      if (active && id.startsWith("camera.")) refresh();
    });
    listen(globalThis.document, "visibilitychange", () => {
      if (document.hidden) halt();
    });
    listen(globalThis, "pagehide", halt);
    if (!root.hidden) {
      active = true;
      refresh();
    }
  })();
}
