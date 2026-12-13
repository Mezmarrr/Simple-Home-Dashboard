# Customising

## Settings (`public/config.js`)

| Setting | What it does |
|---|---|
| `brand`, `brandSub`, `title`, `eyebrow` | Text in the menu and page header |
| `haUrl` | Home Assistant address. Leave empty when served from Home Assistant |
| `lat`, `lon` | Location for the sun before Home Assistant connects (afterwards Home Assistant's location is used) |
| `locale` | Date and time format, such as `en-AU`, `en-US` |
| `currency` | Currency for prices (defaults to Home Assistant's) |
| `tempUnit` | `auto`, `C` or `F` |
| `cameraMinutes` | Auto-stop for live view |
| `solar` | `{ refreshMinutes, fromHour, toHour }`: when and how often *energy today* refreshes (default every 5 minutes, 5 to 19) |

## Your own house picture

`tools/make_variants.py` turns one photo into the three images the page uses:

| File | Used when |
|---|---|
| `house-day.jpg` | Daytime |
| `house-night.jpg` | Night, no lights |
| `house-night-lit.jpg` | Night with the house lights on, before Home Assistant connects |

```bash
pip install pillow numpy
python3 tools/make_variants.py my-house.jpg --footprint "x0,y0,x1,y1;x0,y0,x1,y1" --sheen "x0,y0,x1,y1"
```

- Coordinates are pixels in your photo. Open it in any image editor to read them.
- `--footprint` lists rectangles that cover the roof, which gets the warm glow. Skip it for no glow.
- `--sheen` gives one area (solar panels, a pool) a faint shine at night.
- Photos wider than 1600 px are shrunk (`--width`) so the page stays quick.
- Any aspect ratio works. A top-down (aerial or drone) view works best.

You can also simply replace the three JPGs with your own artwork, for example an illustration or floor plan.

## Devices and glow

Each light that is on casts a warm glow at night, scaled to its brightness. Other devices show as dots: gold for on, orange for open or unlocked, dashed for unavailable. Tap a dot on a phone to see its name.

## Outside temperature

The **Outside** card uses your Home Assistant weather entity (the `weather.*` forecast for your home location, such as Met.no) by default, and also shows the current condition and humidity. To use a specific sensor instead, choose it under **Connect > Devices > Outside temperature**. Temperatures are shown in your Home Assistant unit system, or set `tempUnit` in `config.js`.
