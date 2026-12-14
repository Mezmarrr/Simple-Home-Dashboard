# Orbit Home

A responsive Home Assistant dashboard for a desktop, tablet or phone. Switch between an illustrated roof and a five-room plan, assign devices, follow energy production and check server sensors. The example home is fictional.

![Illustrated roof with a solar array](dashboard/assets/roof.svg)

## Install

**Upgrading from Simple Home Dashboard?** Install Orbit alongside the previous version. The source folder changed from `public` to `dashboard`. Keep `www/house` as a fallback and update your dashboard link to `/local/orbit/index.html` after testing. Orbit uses separate storage keys. Reassign your sensors and rooms in Connect. Existing inventory and layouts are not imported automatically.


[Download the repository as a ZIP](https://github.com/Mezmarrr/Simple-Home-Dashboard/archive/refs/heads/main.zip) and extract it. You need an existing Home Assistant instance and permission to copy files to its configuration directory. The dashboard is a static site with no build step.

1. Find the directory containing `configuration.yaml`. For Home Assistant Container, use the host folder mapped to `/config`.
2. Copy the **dashboard** folder into **www** inside that directory. Rename the copy to **orbit**. Create **www** if needed. The resulting file should be `www/orbit/index.html`.
3. If you just created **www**, restart Home Assistant. Append `/local/orbit/index.html` to the origin of your Home Assistant address and open it in your browser.
4. Select **Connect**. Check the server address carefully. Use a long-lived access token from your Home Assistant profile under Security. A manual token is held in memory and you will need to reconnect after a reload. A same-origin embedded dashboard can use the parent login when available.
5. Choose devices and select **Edit layout** on the house view to position them. Open **Floor plan view** and select a room to assign its entities.

Alternatively, replace step 2 with this command from the extracted directory on a machine with Python 3 and access to the configuration folder.

```sh
python3 install.py /path/to/home-assistant-config
```

The installer refuses to replace an existing installation. For upgrades, back up the installed folder and copy the new files manually, merging your custom settings and assets. Refresh the browser cache.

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

Run `cd dashboard && node ../smoke.cjs` with Node.js 20 or newer for a simulated DOM startup and navigation check. No npm packages are required. Test camera playback and entity control separately against your own server.

Released under the MIT License.
