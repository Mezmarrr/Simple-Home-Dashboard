export default function mount({
  window,
  document,
  listen,
  setInterval,
  clearInterval,
  setTimeout,
  clearTimeout,
}) {
  (function () {
    "use strict";
    var App = window.HouseApp;
    if (!App) return;
    var $ = function (id) {
      return document.getElementById(id);
    };
    var KEY = "orbit_inventory",
      LSKEY = "orbit.inventory",
      MEDIA = "media-source://media_source/local/orbit_inventory";
    var DEFAULT_CATS = [
      "Kitchen",
      "Laundry",
      "Living room",
      "Bedrooms",
      "Bathroom",
      "Heating & cooling",
      "Outdoor & garage",
      "Tech & network",
      "Cleaning",
      "Other",
    ];
    var inv = { items: [] },
      filterCat = "All",
      query = "",
      cur = null,
      isNew = false,
      uploaded = [],
      toDelete = [],
      urlCache = {};

    /* ---------- helpers ---------- */
    function el(tag, cls, text) {
      var e = document.createElement(tag);
      if (cls) e.className = cls;
      if (text != null) e.textContent = text;
      return e;
    }
    function uid() {
      return (
        "i" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
      );
    }
    function parseD(iso) {
      return iso ? new Date(iso + "T00:00:00") : null;
    }
    function fmtD(iso) {
      var d = parseD(iso);
      return d && !isNaN(d)
        ? d.toLocaleDateString("en", {
            day: "numeric",
            month: "short",
            year: "numeric",
          })
        : "";
    }
    function addMonths(iso, n) {
      var d = parseD(iso);
      if (!d) return null;
      d.setMonth(d.getMonth() + Number(n));
      return d;
    }
    function money(v) {
      return v || v === 0
        ? Number(v).toLocaleString("en", { style: "currency", currency: "USD" })
        : "";
    }
    function today() {
      var d = new Date();
      d.setHours(0, 0, 0, 0);
      return d;
    }
    function dayDiff(d) {
      return Math.round((d - today()) / 864e5);
    }
    function note(msg, err) {
      var n = $("invNote");
      n.textContent = msg || "";
      n.className = err ? "err" : "";
      clearTimeout(note.t);
      if (msg)
        note.t = setTimeout(function () {
          n.textContent = "";
        }, 6000);
    }
    function ha() {
      return App.ha;
    }

    /* ---------- storage ---------- */
    function loadLocal() {
      var l = App.lsGet(LSKEY);
      if (l && Array.isArray(l.items)) inv = l;
    }
    function save() {
      App.lsSet(LSKEY, inv);
      if (ha().on)
        App.haCall({
          type: "frontend/set_user_data",
          key: KEY,
          value: inv,
        }).catch(function () {
          note("Save failed. Keep this page open and retry.", true);
        });
    }
    App.onConnected.push(function () {
      App.haCall({ type: "frontend/get_user_data", key: KEY })
        .then(function (r) {
          var v = r && r.value;
          if (v && Array.isArray(v.items)) {
            inv = v;
            App.lsSet(LSKEY, inv);
          } else if (inv.items.length) save();
          render();
        })
        .catch(function () {
          render();
        });
    });
    App.onDisconnected.push(function () {
      render();
    });

    /* ---------- status badges ---------- */
    function badges(it) {
      var out = [];
      if (it.wend) {
        var wd = dayDiff(parseD(it.wend));
        if (wd < 0) out.push(["Warranty expired", "bad"]);
        else if (wd <= 60)
          out.push([
            "Warranty ends in " + wd + (wd === 1 ? " day" : " days"),
            "warn",
          ]);
        else out.push(["Warranty to " + fmtD(it.wend), "ok"]);
      }
      if (it.interval) {
        if (it.serv) {
          var nd = addMonths(it.serv, it.interval),
            sd = dayDiff(nd);
          if (sd < 0) out.push(["Service overdue", "bad"]);
          else if (sd <= 30)
            out.push([
              "Service due " + fmtD(nd.toISOString().slice(0, 10)),
              "warn",
            ]);
          else
            out.push([
              "Next service " +
                nd.toLocaleDateString("en", {
                  month: "short",
                  year: "numeric",
                }),
              "ok",
            ]);
        } else out.push(["No service recorded", "warn"]);
      } else if (it.serv) out.push(["Serviced " + fmtD(it.serv), ""]);
      return out;
    }

    /* ---------- list ---------- */
    function allCats() {
      var seen = {},
        out = [];
      DEFAULT_CATS.concat(
        inv.items.map(function (i) {
          return i.cat || "Other";
        }),
      ).forEach(function (c) {
        if (!seen[c]) {
          seen[c] = 1;
          out.push(c);
        }
      });
      return out;
    }
    function render() {
      var items = inv.items.slice().sort(function (a, b) {
        return a.name.localeCompare(b.name);
      });
      // stats
      var soon = 0,
        due = 0;
      items.forEach(function (it) {
        badges(it).forEach(function (b) {
          if (/^Warranty ends in/.test(b[0])) soon++;
          if (/overdue|^Service due|No service/.test(b[0])) due++;
        });
      });
      var st = $("invStats");
      st.textContent = "";
      [
        [items.length, "ITEMS"],
        [soon, "WARRANTIES ENDING SOON"],
        [due, "SERVICES TO DO"],
      ].forEach(function (x) {
        var c = el("div", "card");
        c.appendChild(el("div", "n", String(x[0])));
        c.appendChild(el("div", "l", x[1]));
        st.appendChild(c);
      });
      // chips
      var chips = $("invChips");
      chips.textContent = "";
      var mk = function (label, n) {
        var b = el("button", null, label);
        b.type = "button";
        b.setAttribute("aria-pressed", String(filterCat === label));
        if (n != null) b.appendChild(el("small", null, String(n)));
        b.addEventListener("click", function () {
          filterCat = label;
          render();
        });
        chips.appendChild(b);
      };
      mk("All", items.length);
      allCats().forEach(function (c) {
        var n = items.filter(function (i) {
          return (i.cat || "Other") === c;
        }).length;
        if (n) mk(c, n);
      });
      // groups
      var q = query.trim().toLowerCase(),
        list = $("invList");
      list.textContent = "";
      var shown = items.filter(function (i) {
        if (filterCat !== "All" && (i.cat || "Other") !== filterCat)
          return false;
        return (
          !q ||
          [i.name, i.brand, i.model, i.serial, i.store, i.notes, i.cat]
            .join(" ")
            .toLowerCase()
            .indexOf(q) > -1
        );
      });
      if (!shown.length) {
        var e = el(
          "div",
          "empty",
          items.length
            ? "Nothing matches that search."
            : "No items yet. Add your first appliance to get started.",
        );
        list.appendChild(e);
        return;
      }
      allCats().forEach(function (c) {
        var group = shown.filter(function (i) {
          return (i.cat || "Other") === c;
        });
        if (!group.length) return;
        var g = el("div", "inv-group");
        g.appendChild(el("h3", null, c.toUpperCase()));
        var grid = el("div", "inv-grid");
        group.forEach(function (it) {
          var b = el("button", "item");
          b.type = "button";
          b.appendChild(el("b", null, it.name));
          b.appendChild(
            el("span", "sub", [it.brand, it.model].filter(Boolean).join(" · ")),
          );
          if (it.pdate)
            b.appendChild(el("span", "tag", "Bought " + fmtD(it.pdate)));
          badges(it).forEach(function (x) {
            b.appendChild(el("span", "tag " + x[1], x[0]));
          });
          var rc = (it.files || []).filter(function (f) {
            return f.type === "Receipt";
          }).length;
          if (rc)
            b.appendChild(
              el("span", "tag ok", rc + (rc === 1 ? " receipt" : " receipts")),
            );
          if (it.manual) b.appendChild(el("span", "tag", "Manual"));
          b.addEventListener("click", function () {
            openItem(it.id);
          });
          grid.appendChild(b);
        });
        g.appendChild(grid);
        list.appendChild(g);
      });
    }

    /* ---------- editor dialog ---------- */
    var FIELDS = {
      name: "f_name",
      cat: "f_cat",
      brand: "f_brand",
      model: "f_model",
      serial: "f_serial",
      pdate: "f_pdate",
      price: "f_price",
      store: "f_store",
      wend: "f_wend",
      manual: "f_manual",
      serv: "f_serv",
      interval: "f_int",
      notes: "f_notes",
    };
    function openItem(id) {
      var it = id
        ? inv.items.filter(function (x) {
            return x.id === id;
          })[0]
        : null;
      isNew = !it;
      cur = it
        ? JSON.parse(JSON.stringify(it))
        : {
            id: uid(),
            name: "",
            cat: filterCat !== "All" ? filterCat : "Kitchen",
            files: [],
          };
      cur.files = cur.files || [];
      uploaded = [];
      toDelete = [];
      Object.keys(FIELDS).forEach(function (k) {
        $(FIELDS[k]).value = cur[k] == null ? "" : cur[k];
      });
      var dl = $("catList");
      dl.textContent = "";
      allCats().forEach(function (c) {
        var o = document.createElement("option");
        o.value = c;
        dl.appendChild(o);
      });
      $("dlgTitle").textContent = isNew ? "Add an item" : cur.name;
      $("itemDelete").hidden = isNew;
      var on = ha().on;
      $("scanLbl").classList.toggle("off", !on);
      $("addLbl").classList.toggle("off", !on);
      $("attNote").textContent = on
        ? "Photos are stored in Home Assistant’s media folder, so every device can see them."
        : "Connect Home Assistant (Setup) to attach receipts and photos.";
      renderThumbs();
      var d = $("itemDlg");
      if (d.showModal) d.showModal();
      else d.setAttribute("open", "");
      if (
        !isNew &&
        window.matchMedia &&
        matchMedia("(pointer:coarse)").matches &&
        document.activeElement &&
        document.activeElement.blur
      )
        document.activeElement.blur();
    }
    function closeDlg() {
      var d = $("itemDlg");
      if (d.close) d.close();
      else d.removeAttribute("open");
    }
    function readForm() {
      Object.keys(FIELDS).forEach(function (k) {
        var v = $(FIELDS[k]).value.trim();
        cur[k] = v;
      });
      cur.price = cur.price === "" ? "" : Number(cur.price);
      cur.interval = cur.interval === "" ? "" : Number(cur.interval);
      cur.cat = cur.cat || "Other";
    }
    function removeMedia(mediaId) {
      if (!ha().on) return Promise.resolve();
      return App.haCall({
        type: "media_source/local_source/remove",
        media_content_id: mediaId,
      }).catch(function () {});
    }
    $("itemForm").addEventListener("submit", function (e) {
      e.preventDefault();
      readForm();
      if (!cur.name) {
        return;
      }
      var i = inv.items
        .map(function (x) {
          return x.id;
        })
        .indexOf(cur.id);
      if (i > -1) inv.items[i] = cur;
      else inv.items.push(cur);
      toDelete.forEach(removeMedia);
      save();
      render();
      closeDlg();
      note("Saved.");
    });
    $("itemCancel").addEventListener("click", function () {
      uploaded.forEach(function (f) {
        removeMedia(f.mediaId);
      });
      closeDlg();
    });
    $("itemDlg").addEventListener("cancel", function () {
      uploaded.forEach(function (f) {
        removeMedia(f.mediaId);
      });
    });
    $("itemDelete").addEventListener("click", function () {
      if (
        !window.confirm(
          "Delete “" + cur.name + "” and its receipts and photos?",
        )
      )
        return;
      (cur.files || []).forEach(function (f) {
        removeMedia(f.mediaId);
      });
      inv.items = inv.items.filter(function (x) {
        return x.id !== cur.id;
      });
      save();
      render();
      closeDlg();
      note("Deleted.");
    });
    $("invAdd").addEventListener("click", function () {
      openItem(null);
    });
    $("invSearch").addEventListener("input", function () {
      query = this.value;
      render();
    });

    /* ---------- receipts & photos ---------- */
    function renderThumbs() {
      var box = $("thumbs");
      box.textContent = "";
      cur.files.forEach(function (f) {
        var t = el("div", "thumb"),
          a = document.createElement("a");
        a.target = "_blank";
        a.rel = "noopener";
        var img = document.createElement("img");
        img.alt = f.type + " photo";
        a.appendChild(img);
        t.appendChild(a);
        t.appendChild(
          el(
            "span",
            null,
            f.type + (f.added ? " · " + fmtD(f.added.slice(0, 10)) : ""),
          ),
        );
        var x = el("button", null, "×");
        x.type = "button";
        x.setAttribute("aria-label", "Remove this photo");
        x.addEventListener("click", function () {
          cur.files = cur.files.filter(function (y) {
            return y.id !== f.id;
          });
          if (
            uploaded.some(function (u) {
              return u.id === f.id;
            })
          ) {
            uploaded = uploaded.filter(function (u) {
              return u.id !== f.id;
            });
            removeMedia(f.mediaId);
          } else toDelete.push(f.mediaId);
          renderThumbs();
        });
        t.appendChild(x);
        box.appendChild(t);
        mediaUrl(f.mediaId)
          .then(function (u) {
            img.src = u;
            a.href = u;
          })
          .catch(function () {
            img.alt = "Couldn’t load";
          });
      });
    }
    function mediaUrl(mediaId) {
      var c = urlCache[mediaId];
      if (c && c.exp > Date.now()) return Promise.resolve(c.url);
      return App.haCall({
        type: "media_source/resolve_media",
        media_content_id: mediaId,
        expires: 3600,
      }).then(function (r) {
        var u = ha().url + r.url;
        urlCache[mediaId] = { url: u, exp: Date.now() + 3000 * 1000 };
        return u;
      });
    }
    function prepImage(file, enhance) {
      return new Promise(function (res) {
        var done = false,
          finish = function (b) {
            if (!done) {
              done = true;
              res(b);
            }
          };
        setTimeout(function () {
          finish(file);
        }, 8000);
        var url;
        try {
          url = URL.createObjectURL(file);
        } catch (e) {
          return finish(file);
        }
        var img = new Image();
        img.onload = function () {
          var sc = Math.min(
              1,
              2000 / Math.max(img.naturalWidth, img.naturalHeight),
            ),
            c = document.createElement("canvas");
          c.width = Math.round(img.naturalWidth * sc);
          c.height = Math.round(img.naturalHeight * sc);
          var x = c.getContext("2d");
          if (enhance && "filter" in x)
            x.filter = "grayscale(1) contrast(1.45) brightness(1.08)";
          x.drawImage(img, 0, 0, c.width, c.height);
          URL.revokeObjectURL(url);
          c.toBlob(
            function (b) {
              finish(b || file);
            },
            "image/jpeg",
            0.85,
          );
        };
        img.onerror = function () {
          URL.revokeObjectURL(url);
          finish(file);
        };
        img.src = url;
      });
    }
    function extFor(b) {
      return /png/.test(b.type)
        ? "png"
        : /webp/.test(b.type)
          ? "webp"
          : /heic|heif/.test(b.type)
            ? "heic"
            : "jpg";
    }
    function attach(files, type) {
      if (!ha().on) {
        note("Connect Home Assistant first.", true);
        return;
      }
      var list = Array.prototype.slice.call(files),
        enh = $("attEnh").checked && type === "Receipt";
      if (!list.length) return;
      $("attNote").textContent =
        "Uploading " +
        list.length +
        (list.length === 1 ? " photo…" : " photos…");
      var chain = Promise.resolve(),
        failed = null;
      list.forEach(function (file) {
        chain = chain
          .then(function () {
            return prepImage(file, enh);
          })
          .then(function (blob) {
            var name =
              cur.id +
              "-" +
              type.toLowerCase().replace(/\s+/g, "-") +
              "-" +
              Date.now() +
              "." +
              extFor(blob);
            var fd = new FormData();
            fd.append("media_content_id", MEDIA);
            fd.append("file", blob, name);
            return App.getToken()
              .then(function (tok) {
                return fetch(
                  ha().url + "/api/media_source/local_source/upload",
                  {
                    method: "POST",
                    headers: { Authorization: "Bearer " + tok },
                    body: fd,
                  },
                );
              })
              .then(function (r) {
                if (r.status === 413)
                  throw new Error("That photo is too large.");
                if (!r.ok)
                  throw new Error(
                    "Home Assistant refused the upload (error " +
                      r.status +
                      ").",
                  );
                return r.json();
              })
              .then(function (j) {
                var rec = {
                  id: uid(),
                  type: type,
                  mediaId: j.media_content_id,
                  added: new Date().toISOString(),
                };
                cur.files.push(rec);
                uploaded.push(rec);
                renderThumbs();
              });
          })
          .catch(function (err) {
            failed = err;
          });
      });
      chain.then(function () {
        $("attNote").textContent = failed
          ? failed.message +
            " Check that Home Assistant has a media folder set up."
          : "Added. Press Save to keep it.";
        $("attNote").className = "note" + (failed ? " err" : "");
      });
    }
    $("scanIn").addEventListener("change", function () {
      attach(this.files, "Receipt");
      this.value = "";
    });
    $("addIn").addEventListener("change", function () {
      attach(this.files, $("attType").value);
      this.value = "";
    });

    /* ---------- export ---------- */
    $("invExport").addEventListener("click", function () {
      if (!inv.items.length) {
        note("Nothing to export yet.", true);
        return;
      }
      var cols = [
        ["Item", "name"],
        ["Category", "cat"],
        ["Brand", "brand"],
        ["Model", "model"],
        ["Serial number", "serial"],
        ["Purchase date", "pdate"],
        ["Price (USD)", "price"],
        ["Bought from", "store"],
        ["Warranty ends", "wend"],
        ["Last serviced", "serv"],
        ["Service every (months)", "interval"],
        ["Manual link", "manual"],
        ["Notes", "notes"],
      ];
      var q = function (v) {
        v = v == null ? "" : String(v);
        return '"' + v.replace(/"/g, '""') + '"';
      };
      var rows = [
        cols
          .map(function (c) {
            return q(c[0]);
          })
          .join(","),
      ];
      inv.items
        .slice()
        .sort(function (a, b) {
          return (
            (a.cat || "").localeCompare(b.cat || "") ||
            a.name.localeCompare(b.name)
          );
        })
        .forEach(function (it) {
          rows.push(
            cols
              .map(function (c) {
                return q(it[c[1]]);
              })
              .join(","),
          );
        });
      var blob = new Blob(["\ufeff" + rows.join("\r\n")], { type: "text/csv" }),
        a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download =
        "orbit-contents-" + new Date().toISOString().slice(0, 10) + ".csv";
      document.body.appendChild(a);
      a.click();
      a.remove();
    });

    loadLocal();
    render();
  })();
}
