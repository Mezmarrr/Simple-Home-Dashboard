# Orbit Home

A responsive Home Assistant dashboard for a desktop, tablet or phone. Switch between an illustrated roof and a five-room plan, assign devices, follow energy production and check server sensors. The example home is fictional.

## Orbit Home 2.3.4

[Install Orbit Home 2.3.4](orbit-v2/README.md) alongside the original dashboard. This release adds Weather, a robot vacuum map and controls, a wall display, animated rooftop solar and personal lighting room selections. See the [optional integrations](orbit-v2/README.md#optional-integrations) before enabling live devices. Open **House → Design** to arrange 12 widgets, choose favourite devices and save a layout for each Home Assistant account. The React client includes a seven-tab family planner, Garden journal, Contents register, camera wall and six responsive themes. TanStack Query caches history and calendar reads. Zustand tracks the live session.

**Upgrading from the preview?** Signed-in users can now operate devices as soon as Home Assistant connects. Check account permissions and review the settings before deploying.

## Optional Jarvis assistant

[Set up Jarvis](jarvis/README.md) for local text conversations, voice through Home Assistant Assist, optional household context and Android wake words. The guide includes CPU and NVIDIA deployment, local speech services, testing and rollback. Jarvis is off by default. The dashboard and standalone demo need no AI services.

On an existing installation, follow the upgrade steps in the guide. Keep your installed settings private.

## Choose a layout

Open **Theme** near the clock. Preview a layout, then save or cancel. The installed dashboard remembers the choice in the current browser, separately for each Home Assistant user when an account is available. The standalone demo resets on refresh.

| Theme | Desktop layout |
| --- | --- |
| Orbit | Midnight blue with a classic sidebar |
| Pearl | Silver panels, compact navigation and charts on the right |
| Ember | Copper highlights, top navigation and a panoramic house view |
| Reef | Mint accents with readings on the left |
| Dune | Linen and milk chocolate with charts on the left |
| Iris | Lavender tiles above the house and navigation on the right |

On phones, the bottom bar opens House, Family, Cameras and Energy. **More** opens Contents, Budget, Servers and Connect. Turn off Focus to see the overview tiles.

For an existing Orbit installation, back up your dashboard and copy the updated `index.html`, `jarvis.js`, `themes.css` and `themes.js` together. Keep your own configuration and artwork. Reload the dashboard after updating.

## Try Pine House in your browser

**[Open the standalone demo file](docs/index.html)** and click **Download raw file** in GitHub’s file toolbar. Open the downloaded HTML in a modern browser. If you already downloaded this repository, double-click `docs/index.html`. No sign-in, install or server required.

1. Choose **Try a light** and toggle the lounge light. Switch to the roof to see the solar outline.
2. Open **Explore Family → Chores**. Complete a task, then spend stars in **Rewards**. Try adding an event or editing a meal.
3. Select **Slideshow** to see animated landscape illustrations. Tap to return.

The people, devices, camera illustrations and numbers are fictional. The budget is an example calculator. Changes stay in memory and reset when you refresh. The demo is independent of the installed dashboard. To host the demo on GitHub Pages, select the `main` branch and `/docs` folder as the publishing source.

![Illustrated roof with a solar array](dashboard/assets/roof.svg)

## Before you start

**Replace the example settings with your own values on the installed copy.** The house and room drawings are fictional. No account, server, calendar, photo album, token or family roster is bundled. Keep your working installation separate from the Git checkout.

- **Dashboard only** includes the interactive house, device controls, cameras, energy, server sensors, inventory, optional budget frame and family calendar.
- **With Family Hub** adds a shared morning briefing, chores, star rewards, a weekly meal planner, shopping and an optional Immich photo frame. Follow the additional setup below.

## Install

**Upgrading from Simple Home Dashboard?** Install Orbit alongside the previous version. The source folder changed from `public` to `dashboard`. Keep `www/house` as a fallback and update your dashboard link to `/local/orbit/index.html` after testing. Orbit uses separate storage keys. Reassign your sensors and rooms in Connect. Existing inventory and layouts are not imported automatically.


Choose **Code → Download ZIP** on GitHub and extract it. You need an existing Home Assistant instance and permission to copy files to its configuration directory. The dashboard is a static site with no build step.

1. Find the directory containing `configuration.yaml`. For Home Assistant Container, use the host folder mapped to `/config`.
2. Copy the **dashboard** folder into **www** inside that directory. Rename the copy to **orbit**. Create **www** if needed. The resulting file should be `www/orbit/index.html`.
3. If you just created **www**, restart Home Assistant. Append `/local/orbit/index.html` to the origin of your Home Assistant address and open it in your browser.
4. Select **Connect**. Check the server address carefully. Use a long-lived access token from your Home Assistant profile under Security. A manual token is held in memory and you will need to reconnect after a reload. A same-origin embedded dashboard can use the parent login when available.
5. Choose devices and select **Edit layout** on the house view to position them. Open **Floor plan view** and select a room to assign its entities.

Alternatively, replace step 2 with this command from the extracted directory on a machine with Python 3 and access to the configuration folder.

```sh
python3 install.py "CONFIG_FOLDER" --family
```

Replace `"CONFIG_FOLDER"` with the folder containing your own `configuration.yaml`. Omit `--family` for the dashboard alone. The command copies files. Complete the settings and restart steps below for Family Hub.

The installer refuses to replace an existing installation. For upgrades, back up the installed folder and copy the new files manually, merging your custom settings and assets. Refresh the browser cache.

## Set up Family Hub

Use this integration only on a trusted household instance. **Every authenticated Home Assistant user can read and modify the board and request photos from the selected album.** There is no parental approval or per-user separation.

1. If you used `--family`, proceed to step 2. For a manual install, copy `custom_components/family_hub` into your Home Assistant configuration directory under `custom_components/family_hub`. Copy `orbit-family.example.json` to `orbit-family.json` beside `configuration.yaml`, outside `www`.
2. Open that private JSON file. **Replace every member placeholder** with a unique short name. Add or remove entries as needed. Chores and star balances use those labels, so keep them stable. The board stays disabled until you replace the labels.
3. **Without Immich**, replace the entire `immich` object with `null`. With Immich, replace the three values below. Do not store the file or key in the repository or the dashboard folder.
4. Make the file readable by the Home Assistant service account. The installer creates it with owner-only permissions. Set ownership appropriately if you ran the installer as another user. Protect backups too.
5. Add this top-level entry once in `configuration.yaml`, validate your configuration and restart Home Assistant.

```yaml
family_hub:
```

| Placeholder | Your value |
|---|---|
| `REPLACE_IMMICH_HOST` | Replace the whole URL with your trusted Immich server origin, including scheme and port if needed. Prefer HTTPS. Leave off `/api`. |
| `REPLACE_ALBUM_UUID` | The album ID from your signed-in album page. Use an album intended for everyone on the display. |
| `REPLACE_IMMICH_API_KEY` | Your restricted key with `album.read`, `asset.read` and `asset.view`. Prefer an account with access only to the intended photos. |

After connecting, open **Family → Today**. Look for **Shared household • Synced**. Create a chore and check it on a second screen. The board refreshes every five seconds while visible. If another screen saved first, review its changes and retry. Completing a chore earns stars. Redeeming spends them. Clearing completed tasks preserves stars. The meal plan starts Monday. The briefing includes all calendars available to the connected user.

Choose **Start slideshow** or leave Family idle for two minutes. The photo frame uses a 10-second cadence with 2.5-second crossfades, slides and zoom fades. The clock and weather remain stationary. Reduced motion disables animation. Without an album it shows the clock and weather. Tap to return. If photos fail, check album access, key permissions and connectivity from the Home Assistant host. The board lives in Home Assistant storage and is independent of the web files.

### Upgrade from a previous Orbit release

Back up the installation. Replace the dashboard files, keeping your own drawings and merging your existing settings into the new `config.js`, including the new `window.familyPlanner` defaults. Follow the manual steps above to add Family Hub. For an existing Family Hub, back up its component and private settings, replace only the component code and retain the local JSON and Home Assistant storage. Restart, then hard-refresh the dashboard or change your iframe query string to `?v=364`.

## Try it offline

Open `dashboard/index.html` locally to explore the illustration, room layout and time slider. Live readings require a connection. Use your own trusted installation for sign-in.

## Set up optional features

- **Cameras** uses your existing camera entities. Live viewing depends on your browser and camera integration.
- **Energy** accepts W, kW or MW for power and Wh, kWh or MWh for daily energy. Map grid, consumption and tariff inputs in **Connect → Rooms, energy, weather & server settings**. The illustrated solar outline follows positive production. Daylight uses example coordinates until the server supplies its location. The clock uses the browser time zone.
- **Servers** displays sensor, binary sensor and update entities you choose. Add monitoring integrations to Home Assistant first. No host agent or direct access to a container engine is required.
- **Contents** tracks purchases and warranties. Attachments require a writable Home Assistant local media source and an `orbit_inventory` folder beneath it. Check media permissions before uploading receipts.
- **Budget** can display a separate trusted web app that permits embedding. Enter its address under Connect or leave it blank. No finance service or database is bundled.
- **Focus** enlarges the house. Press Escape to exit. Tablet mode supports an idle clock.

## Customise your installed copy

Edit `config.js` in the installed folder to change the title, currency, metrics and rooms. Use a three-letter currency code. Rates are entered in hundredths of the currency unit. The outside reading uses Celsius.

![Example interior](dashboard/assets/plan.svg)

The drawings in `assets` share a 1600 × 1000 canvas. Edit `roof.svg`, `plan.svg` and `labels.svg` together. Match each room in `config.js` to its rectangle using the name, left edge, top edge, width and height. The solar outline is the `pvEdge` path in `index.html`. Keep room names unique.

## Privacy and sharing

Keep the repository separate from your installed copy. Home Assistant can serve files in `www` without authentication. Never put credentials, private images, addresses or backup files there. Use HTTPS and a trusted browser profile. Only connect to a server you control. Do not use a public hosted demo for sign-in.

Device layouts, inventory and solar settings can be saved to Home Assistant user data and cached in the browser. Room mappings and the optional budget URL use browser storage. Disconnecting does not wipe that storage. Use separate browser profiles for different users or households.

Before contributing, inspect the staged files and diff. Ignore rules do not protect edits to tracked files. Use only synthetic examples in screenshots and issues.

## Development

Run `cd dashboard && node ../smoke.cjs` with Node.js 20 or newer for a simulated DOM startup and navigation check. Open the local file `tests/jarvis.html` in a browser for offline chat checks with simulated replies. Look for PASS. No npm packages are required. Test camera playback and entity control separately against your own server.

Released under the MIT License.

## Family calendar

Open **Family → Calendar** after connecting. The dashboard finds Home Assistant calendar entities automatically. Tap a calendar name to filter, a date to see its schedule or an event for details. Month and week begin on Monday. Agenda shows the next 14 days from the selected date. All-day end dates in the form are inclusive. Times use your browser time zone.

Event changes go to the source calendar. Editing and deleting require a supported calendar and an event ID. Manage repeating events in the source calendar. Filters are saved in the current browser. The calendar refreshes once a minute while visible. No family accounts or external screen saver images are configured in this edition.
