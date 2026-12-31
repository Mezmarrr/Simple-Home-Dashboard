import { useEffect, useRef, useState, type PointerEvent } from "react";
import {
  GripVertical,
  ChevronUp,
  ChevronDown,
  Plus,
  Minus,
  Maximize2,
  Minimize2,
  X,
  Check,
  RotateCcw,
  ImagePlus,
  LayoutDashboard,
  Eye,
  House,
  Star,
  UserRound,
  SlidersHorizontal,
} from "lucide-react";
import { current } from "./ha";
import { defaults, labels, pages, themes, type Profile } from "./profile";
import Home from "./Home";
import { Avatar } from "./Personal";
const sections = ["Widgets", "Favourites", "Profile", "Order"];
const icons = [LayoutDashboard, Star, UserRound, SlidersHorizontal];
const toggle = (xs: string[], v: string) =>
  xs.includes(v) ? xs.filter((x) => x !== v) : [...xs, v];
function Sort({
  items,
  update,
  widgets,
  p,
  patch,
}: {
  items: string[];
  update: (v: string[]) => void;
  widgets?: boolean;
  p: Profile;
  patch: (v: Partial<Profile>) => void;
}) {
  const list = useRef<HTMLDivElement>(null),
    drag = useRef(-1),
    [over, hover] = useState(-1);
  function move(i: number, to: number) {
    if (i === to || to < 0 || to >= items.length) return;
    const order = items.slice();
    order.splice(to, 0, ...order.splice(i, 1));
    update(order);
  }
  function track(e: PointerEvent<HTMLButtonElement>) {
    if (drag.current < 0 || !list.current) return;
    const all = Array.from(list.current.children);
    const box = list.current.closest(".designBody")!,
      r = box.getBoundingClientRect();
    if (e.clientY > r.bottom - 38) box.scrollTop += 15;
    if (e.clientY < r.top + 38) box.scrollTop -= 15;
    const i = all.findIndex(
      (el) => el.getBoundingClientRect().bottom > e.clientY,
    );
    hover(i < 0 ? all.length - 1 : i);
  }
  return (
    <div className="sortList" ref={list}>
      {items.map((x, i) => {
        const title = widgets ? labels[x] : x,
          wide = p.wide.includes(x);
        return (
          <div
            className={"sortRow" + (over === i ? " drop" : "")}
            key={x}
            data-row={x}
          >
            <button
              title={"Drag " + title}
              className="grip"
              onPointerDown={(e) => {
                drag.current = i;
                e.currentTarget.setPointerCapture(e.pointerId);
                hover(i);
              }}
              onPointerMove={track}
              onPointerCancel={() => {
                drag.current = -1;
                hover(-1);
              }}
              onPointerUp={() => {
                if (drag.current >= 0) move(drag.current, over);
                drag.current = -1;
                hover(-1);
              }}
            >
              <GripVertical />
            </button>
            <span>
              {title}
              {widgets && <small>{wide ? "Full width" : "Auto width"}</small>}
            </span>
            <button
              title={"Move " + title + " up"}
              disabled={!i}
              onClick={() => move(i, i - 1)}
            >
              <ChevronUp />
            </button>
            <button
              title={"Move " + title + " down"}
              disabled={i === items.length - 1}
              onClick={() => move(i, i + 1)}
            >
              <ChevronDown />
            </button>
            {widgets && (
              <>
                <button
                  title={"Full width · " + title}
                  aria-pressed={wide}
                  onClick={() =>
                    patch({ custom: true, wide: toggle(p.wide, x) })
                  }
                >
                  {wide ? <Minimize2 /> : <Maximize2 />}
                </button>
                <button
                  title={"Remove " + title}
                  disabled={items.length === 1}
                  onClick={() => update(items.filter((v) => v !== x))}
                >
                  <Minus />
                </button>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}
async function thumbnail(file: File) {
  if (
    !/^image\/(jpeg|png|webp)$/.test(file.type) ||
    file.size > 12 * 1024 * 1024
  )
    throw Error();
  const image = await createImageBitmap(file);
  try {
    const c = document.createElement("canvas");
    c.width = c.height = 144;
    const size = Math.min(image.width, image.height);
    c.getContext("2d")!.drawImage(
      image,
      (image.width - size) / 2,
      (image.height - size) / 2,
      size,
      size,
      0,
      0,
      144,
      144,
    );
    const result = c.toDataURL("image/jpeg", 0.77);
    if (result.length > 40000) throw Error();
    return result;
  } finally {
    image.close();
  }
}
export default function Designer({
  initial,
  roomStart,
  save,
  close,
  saving,
}: {
  initial: Profile;
  roomStart: boolean;
  save: (p: Profile) => Promise<void>;
  close: () => void;
  saving: boolean;
}) {
  const [p, set] = useState(initial),
    [section, tab] = useState(roomStart ? 3 : 0),
    [filter, search] = useState(""),
    [preview, view] = useState(false),
    [error, fail] = useState(""),
    [processing, wait] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null),
    body = useRef<HTMLDivElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  useEffect(() => {
    if (body.current) {
      body.current.scrollTop = 0;
      if (roomStart && section === 3)
        body.current
          .querySelector(".roomChoices")
          ?.scrollIntoView({ block: "center" });
    }
  }, [section]);
  function patch(v: Partial<Profile>) {
    set((old) => ({ ...old, ...v }));
    fail("");
  }
  function widgets(xs: string[]) {
    patch({ widgets: xs, custom: true });
  }
  function pick(kind: "devices" | "shortcuts", x: string) {
    const xs = toggle(p[kind], x),
      k = kind === "devices" ? "favourites" : "shortcuts";
    if (xs.length > 12) return fail("Choose up to 12 devices.");
    const add = xs.includes(x) && !p.widgets.includes(k);
    patch({
      [kind]: xs,
      ...(add ? { widgets: [k, ...p.widgets], custom: true } : {}),
    });
  }
  const devices =
    section === 1
      ? [
          ...new Set([
            ...p.devices,
            ...Object.keys(current()).filter((id) =>
              /^(light|fan|switch)\./.test(id),
            ),
          ]),
        ]
          .map((id) => ({
            id,
            title: String(current()[id]?.attributes.friendly_name || id),
          }))
          .filter((x) =>
            (x.title + " " + x.id).toLowerCase().includes(filter.toLowerCase()),
          )
          .sort((a, b) => a.title.localeCompare(b.title))
      : [];
  const pending = saving || processing;
  return (
    <dialog
      className="designer"
      aria-label="Dashboard designer"
      ref={dialog}
      data-theme={p.theme}
      onCancel={(e) => {
        e.preventDefault();
        if (!pending) close();
      }}
    >
      <div className="designHead">
        <div>
          <small>ORBIT HOME · 2.3.4</small>
          <h2>Dashboard designer</h2>
        </div>
        <button disabled={pending} aria-label="Cancel design" onClick={close}>
          <X />
        </button>
      </div>
      <div className="editGrid" data-preview={preview}>
        <div className="controls">
          <div className="designTabs">
            {sections.map((x, i) => {
              const Icon = icons[i];
              return (
                <button
                  key={x}
                  aria-pressed={section === i}
                  onClick={() => tab(i)}
                >
                  <Icon />
                  {x}
                </button>
              );
            })}
          </div>
          <div className="designBody" ref={body}>
            {section === 0 ? (
              <>
                <div className="line">
                  <h3>On your home screen</h3>
                  <small>
                    {p.widgets.length} of {Object.keys(labels).length}
                  </small>
                </div>
                <p>
                  Drag the grip or use the arrows. Expand a tile to fill a row.
                  Phones stack tiles in order.
                </p>
                <Sort
                  widgets
                  p={p}
                  patch={patch}
                  items={p.widgets}
                  update={widgets}
                />
                <h3>Add widgets</h3>
                <div className="addGrid">
                  {Object.keys(labels)
                    .filter((x) => !p.widgets.includes(x))
                    .map((x) => (
                      <button
                        key={x}
                        onClick={() => widgets([...p.widgets, x])}
                      >
                        <Plus />
                        {labels[x]}
                      </button>
                    ))}
                </div>
                <button
                  className="resetDesign"
                  onClick={() => {
                    const d = defaults();
                    patch({
                      widgets: d.widgets,
                      wide: d.wide,
                      custom: false,
                      compact: false,
                      plan: false,
                    });
                  }}
                >
                  <RotateCcw />
                  Restore theme layout
                </button>
              </>
            ) : section === 1 ? (
              <>
                <h3>Page shortcuts</h3>
                <p>Choosing a page or device adds its widget to House.</p>
                <div className="addGrid">
                  {pages.slice(1).map((x) => (
                    <button
                      key={x}
                      aria-pressed={p.shortcuts.includes(x)}
                      onClick={() => pick("shortcuts", x)}
                    >
                      {p.shortcuts.includes(x) ? <Check /> : <Plus />}
                      {x}
                    </button>
                  ))}
                </div>
                <h3>Favourite devices · {p.devices.length}/12</h3>
                <input
                  type="search"
                  placeholder="Find a light, fan or switch"
                  aria-label="Search devices"
                  value={filter}
                  onChange={(e) => search(e.target.value)}
                />
                <div className="deviceList">
                  {devices.map(({ id, title }) => (
                    <button
                      key={id}
                      aria-pressed={p.devices.includes(id)}
                      onClick={() => pick("devices", id)}
                    >
                      {p.devices.includes(id) ? <Check /> : <Plus />}
                      <span>
                        {title}
                        <small>{id}</small>
                      </span>
                    </button>
                  ))}
                </div>
                {!devices.length && <p>No matching devices</p>}
              </>
            ) : section === 2 ? (
              <>
                <h3>Your profile</h3>
                <p>
                  Saved to this Home Assistant account across devices. Anyone
                  sharing this account sees the same profile.
                </p>
                <label>
                  Greeting name
                  <input
                    maxLength={36}
                    placeholder="Leave blank for Home overview"
                    value={p.name}
                    onChange={(e) => patch({ name: e.target.value })}
                  />
                </label>
                <div className="wrap">
                  <Avatar p={p} />
                  <label className="upload">
                    <ImagePlus />
                    Choose photo
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      disabled={pending}
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        wait(true);
                        try {
                          patch({ photo: await thumbnail(f) });
                        } catch {
                          fail("Use a JPEG, PNG or WebP image under 12 MB.");
                        } finally {
                          wait(false);
                        }
                      }}
                    />
                  </label>
                  {p.photo && (
                    <button onClick={() => patch({ photo: "" })}>
                      Remove photo
                    </button>
                  )}
                </div>
                <small>Only a square thumbnail is saved.</small>
                <h3>Theme</h3>
                <div className="addGrid">
                  {themes.map((t) => (
                    <button
                      key={t}
                      data-theme={t}
                      aria-pressed={p.theme === t}
                      onClick={() => patch({ theme: t })}
                    >
                      {p.theme === t && <Check />}
                      {t}
                    </button>
                  ))}
                </div>
                <h3>Display</h3>
                <div className="wrap">
                  <button
                    aria-pressed={p.compact}
                    onClick={() => patch({ compact: !p.compact })}
                  >
                    Compact spacing
                  </button>
                  <button
                    aria-pressed={p.plan}
                    onClick={() => patch({ plan: !p.plan })}
                  >
                    Start on floor plan
                  </button>
                </div>
              </>
            ) : (
              <>
                <h3>Page order</h3>
                <p>
                  House stays first. The next three pages join it on the phone
                  navigation bar. The rest appear under More.
                </p>
                <Sort
                  p={p}
                  patch={patch}
                  items={p.nav.slice(1)}
                  update={(xs) => patch({ nav: ["House", ...xs] })}
                />
                <h3>Lighting rooms</h3>
                <div className="addGrid roomChoices">
                  {p.rooms.map((name) => (
                    <button
                      key={name}
                      aria-pressed={!p.hiddenRooms.includes(name)}
                      onClick={() =>
                        patch({
                          hiddenRooms: p.hiddenRooms.includes(name)
                            ? p.hiddenRooms.filter((x) => x !== name)
                            : [...p.hiddenRooms, name],
                        })
                      }
                    >
                      {name}
                    </button>
                  ))}
                </div>
                <Sort
                  p={p}
                  patch={patch}
                  items={p.rooms}
                  update={(rooms) => patch({ rooms })}
                />
              </>
            )}
          </div>
        </div>
        <div className="designPreview">
          <div className="line">
            <b>
              <Eye /> Preview
            </b>
            <small>
              {p.theme} · {p.custom ? "Custom layout" : "Theme layout"}
            </small>
          </div>
          <div inert className="previewInner">
            <div className="wrap">
              <Avatar p={p} />
              <h2>{p.name ? "Hello, " + p.name : "Home overview"}</h2>
            </div>
            <Home profile={p} />
          </div>
        </div>
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="designFoot">
        <button className="swapPreview" onClick={() => view(!preview)}>
          {preview ? (
            <>
              <SlidersHorizontal />
              Edit
            </>
          ) : (
            <>
              <Eye />
              Preview
            </>
          )}
        </button>
        <button disabled={pending} onClick={close}>
          Cancel
        </button>
        <button
          disabled={pending}
          className="accent"
          onClick={async () => {
            try {
              await save({ ...p, name: p.name.trim() });
              close();
            } catch (e) {
              fail(
                e instanceof Error ? e.message : "Save failed. Please retry.",
              );
            }
          }}
        >
          <Check />
          {saving ? "Saving…" : "Save design"}
        </button>
      </div>
    </dialog>
  );
}
