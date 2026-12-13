# Home Dashboard for Home Assistant

A small, local-first web page that shows your home as an **aerial picture that follows the sun**, with your Home Assistant devices placed where they really are. No build step, no cloud, no third-party requests: it is plain HTML, CSS and JavaScript.

![House at night, desktop](docs/images/desktop-night.png)

## What it does

- **Day and night house.** Your aerial photo crossfades between day, dusk and night using Home Assistant's `sun.sun`. Lights that are on glow on the house at night.
- **Devices where they live.** Pick lights, switches, door and motion sensors, locks, covers and fans, then drag each one to its spot on the picture. Layout is saved to your Home Assistant user, so every screen shows the same house.
- **Solar strip.** Live solar power and energy today across the top of the house picture, with a bar showing output against your inverter size. Energy today refreshes every 5 minutes between 5 am and 7 pm (configurable). See [docs/solar.md](docs/solar.md).
- **Air purifier card.** Pick a purifier and it finds the related sensors on its own: PM2.5 with an air-quality rating, humidity, temperature, allergen index, filter life.
- **Cameras.** Tap a camera to start live view (low-latency WebRTC, with an automatic fallback). Battery cameras only wake when you ask, and live view stops by itself.
- **Home & Contents register.** An inventory of appliances by category (kitchen, laundry, ...) with purchase date, price, warranty, service history, manual link and **receipt scanning** from your phone camera. Warranty and service reminders, and CSV export for insurance.
- **Works on phones.** Bottom tab bar, full-screen item editor, install-to-home-screen support.

| Phone | Contents register |
|---|---|
| ![Phone](docs/images/phone-house.png) | ![Contents](docs/images/phone-contents.png) |

## Quick start

1. Copy the **`public`** folder into your Home Assistant config folder as `www/house`, so that `index.html` ends up at `<config>/www/house/index.html`. If `www` did not exist, **restart Home Assistant once**. See [docs/hosting.md](docs/hosting.md) for every install type.
2. Open `http://<your-home-assistant>:8123/local/house/index.html`.
3. **Connect** page: paste a [long-lived access token](https://www.home-assistant.io/docs/authentication/#your-account-profile) and press Connect. (Skip this if you add it to the sidebar as below: it then signs in with your Home Assistant login.)
4. Tick the devices you want, press **Edit layout** on the House page and drag them into place.

### Add it to the Home Assistant sidebar

Settings, Dashboards, Add dashboard (new from scratch), open it, edit, Raw configuration editor, and paste:

```yaml
views:
  - title: House
    panel: true
    cards:
      - type: iframe
        url: /local/house/index.html
        aspect_ratio: 100%
```

## Use your own house

The demo uses a drawn placeholder. To use your own aerial or drone photo, run the helper, which writes the day, night and lit-night images into `public/assets/`:

```bash
pip install pillow numpy
python3 tools/make_variants.py my-house.jpg
# optional: glow around the roof, and a shine on solar panels (pixel rectangles x0,y0,x1,y1)
python3 tools/make_variants.py my-house.jpg --footprint "400,90,630,480;250,260,400,480" --sheen "290,280,410,370"
```

Any image proportions work. Details in [docs/customising.md](docs/customising.md).

## Settings

Edit `public/config.js` (no secrets go in there): title and menu text, fallback location, locale, currency, temperature unit, camera timeout. Once connected, location, currency and units come from Home Assistant.

## Requirements

- Home Assistant (any install type) on your local network.
- A modern browser. Camera live view needs Home Assistant's WebRTC support (go2rtc). Without it the dashboard falls back to a slower basic stream.
- Receipt photos are stored in Home Assistant's media folder, so a persistent `/media` is needed. See [docs/receipts-storage.md](docs/receipts-storage.md).

## Privacy and security

- Everything runs in your browser and talks only to **your** Home Assistant. There are no analytics, fonts or scripts loaded from other sites.
- Your access token is stored in that browser's local storage (not used when embedded in the sidebar). Anyone with the token can control your home, so **use this on your home network and do not expose it to the internet** without proper authentication in front.
- Inventory details are saved to your Home Assistant user data and mirrored in the browser. Receipts are stored in Home Assistant's media folder.

## Status

Built and used on a Home Assistant Container install. Some features, notably camera live view and receipt upload, follow Home Assistant's own protocols and were tested against a simulated server rather than every hardware combination, so please open an issue if something misbehaves. Include your Home Assistant version and what the connection message says.

## Credits

Visual style inspired by [prmgr-observatory-starter](https://github.com/Mead42/prmgr-observatory-starter) (MIT). The day/night idea and camera signalling follow Home Assistant's own frontend behaviour.

## Licence

MIT, see [LICENSE](LICENSE).
