# Orbit Home 2.3.4

A React and TypeScript dashboard for Home Assistant. Version 2.3.4 adds Weather, Vacuum, wall display mode and personalised lighting rooms. Orbit brings Family, Garden, Contents and Cameras into the dashboard without loading the original tool pages in separate frames. The optional Budget app still runs separately.

**Live controls are enabled when Home Assistant connects.** The extra preview lock is gone. Home Assistant account permissions still apply. A disconnect disables service calls and clears cached queries. Test with a restricted account before adding the dashboard to a shared display.

## Personalise your dashboard

Open **House → Design** or **Settings → Design dashboard**. The original theme layout stays in place until you customise the widgets.

- **Widgets** lets you add or remove tiles, drag the grips or use the arrows, and expand a tile across a row. On phones, use Preview to check the stacked order.
- **Favourites** lets you pin lights, fans, switches and page shortcuts.
- **Profile** lets you choose a theme, greeting name, optional photo, spacing and initial house view.
- **Order** changes the room and page order. House stays first. The next three pages appear in the mobile bar.

Choose **Save design** to sync through Home Assistant. **Cancel** discards edits. **Restore theme layout** returns the widget grid to its theme defaults once saved. Devices signed in to the same account share a design, including the optional cropped photo. Use separate accounts for separate profiles. Hiding a widget does not change permissions.

The six standard widgets cover the house view, lighting, solar, summary, air purifier and Jarvis. Add favourite devices, shortcuts, weather, lighting energy, Family tasks or Coming up. Tasks needs Family Hub. Coming up expects a planner sensor with a timestamp state and an events attribute containing title, day, at and until (Unix seconds). The optional Budget app can follow the selected theme through the orbitTheme query parameter and orbit:theme messages. Validate the sending origin before accepting messages in your app.

## Install or upgrade

1. Follow the [original setup guide](../README.md) to install Orbit. Keep the original dashboard available. This client reuses the public roof, floor plan and label illustrations from the sibling Orbit web folder.
2. Install a current Node.js LTS release on your development machine. From the repository root, run the following commands. Chrome is required for the last step.

```sh
cd orbit-v2
npm ci
npm test
npm run build
node smoke.mjs
```

Run these tests before customising the example settings. The browser test intercepts requests and uses synthetic data. It checks six themes across ten widths, seven Family tabs, Garden journal creation, Contents editing, camera controls, live updates, history request deduplication, a group command, Assist, disconnection, designer layouts, account switching and conflicting edits.

3. Edit [settings.ts](src/settings.ts) in a private working copy. Replace the fictional IDs or remove unused entries. Run `npm run build` again.
4. Back up any existing installation. Copy the contents of `dist` into the web folder named `orbit-v2` beside the original `orbit` folder. Copy assets first and replace the index last. No Node server is needed.
5. In Home Assistant, create or update a Webpage dashboard pointing to `/local/orbit-v2/index.html?v=2.3.4`. Open it through the same Home Assistant origin. Verify your devices and permissions before choosing a default dashboard.

To roll back, select the original dashboard or restore the previous files and Webpage URL. Saved edits and device actions persist.

## Configure the features

- **Lighting** uses individual light entities. Groups reference entries in the lights array. The first `indoorCount` entries contribute to the energy estimate at `watts` per bulb. Dimming and standby are excluded. History is measured from browser-local midnight and cached for five minutes.
- **Floor plan** pins use a zero-based light index and horizontal and vertical positions from 0 to 10000. The optional text helper overrides the fallback pins. Replace illustrations only in a private installation.
- **Energy and air** accept current generation in watts, daily energy, a weather entity, fan and particulate sensor.
- **Family** provides Today, Calendar, Chores, Rewards, Meals, Cookbook and Shopping. Add each calendar as a tuple of entity ID, display label and colour. An empty list displays no calendars. The calendar uses the signed-in account's permissions. Calendar reads run in parallel and cache for 15 seconds. Refresh or save an event to clear the calendar cache. Install [Family Hub](../custom_components/family_hub) using the [main guide](../README.md) for shared lists and members. Member labels come from its private profile. Leave idle at zero to disable the photo frame.
- **Garden** stores a journal and shortlist per Home Assistant user. The planting windows are examples. Adapt them to your climate. This edition does not schedule notifications or use a private weather service.
- **Contents** shares the original public Orbit inventory key and media source. Back up inventory and attachments before edits. Verify that Home Assistant media storage is online.
- **Cameras** use the configured camera list. Start streams on demand or refresh stills in parallel. **Budget** accepts a trusted app origin. Leave it blank if unused.
- **Jarvis** is optional. Follow the [local assistant guide](../jarvis/README.md) and name an Assist pipeline **Jarvis**. Sending a message can control devices if your agent has that permission.
- **Servers** expects a sensor with a Unix timestamp in `received`, a `docker_ok` flag and a `containers` array with name, state and health. **Coming up** accepts a planner sensor with a timestamp state and an events attribute containing day, title, at and a Unix end time named until. These reporters are optional and are not installed automatically.

## Privacy

Client settings and bundled assets can be read by anyone able to retrieve the dashboard. Keep credentials, household records and personal images out of the client. Do not commit your customised settings or generated build. The example uses fictional mappings and requires no exported Home Assistant configuration.
## Optional integrations

Use a private working copy of `src/settings.ts`. All example IDs are placeholders. Never commit settings, generated weather files, maps, credentials or a customised build.

- **House → Lighting → Rooms** selects which groups appear for your account. Save the design to sync it. Hiding a room leaves the energy estimate unchanged. List each light in `lights` once and assign groups using those IDs.
- **House → Wall display** requests full screen and a wake lock where supported. Use Pages to navigate and Exit to leave. Check the device sleep timer if the browser refuses the request.
- **Solar** uses the live power sensor in W or kW and `capacityWatts`. The animation fits the bundled illustration. Adjust the SVG outline and CSS bounds together for custom artwork.
- **Vacuum** uses `robot.vacuum` and an authenticated HA map camera in `robot.cam`. Set the sensor prefix and optional cleaning mode, suction and water selects. Segment cleaning expects Dreame-compatible rooms and the `dreame_vacuum.vacuum_clean_segment` service. Review the selected rooms before confirming. Locate plays a sound.
- **Family → Today** can display a verse from an authorised source using `verse` with text and reference attributes. No translations or access keys are bundled.
- **Weather** uses your HA weather entity and solar forecast sensors. Jarvis buttons send a question through the configured Assist pipeline. Configure weather access for that agent separately.

### Optional weather feed

The page works without a collector. To enable animated radar and forecasts, run `collect.py` separately with Python 3.10+, Pillow and a time zone database. Set these environment variables privately before running it.

| Variable | Value |
| --- | --- |
| ORBIT_OUTPUT | Dedicated writable directory served at a relative URL accessible to Orbit |
| ORBIT_LAT, ORBIT_LON | Approximate regional centre in decimal degrees |
| ORBIT_ZONE | IANA time zone for forecasts |
| ORBIT_UV | Optional ARPANSA station ID from its UV XML feed |
| ORBIT_WARNINGS | Optional Bureau of Meteorology warnings RSS product filename ending in .xml |
| ORBIT_RAIN, ORBIT_STATION | Optional Bureau observation product in the form PRODUCT/PRODUCT.STATION.json and exact station name |

Set `environment.dir` to the matching relative URL ending in a slash and `environment.zone` to the same time zone. Run the collector once, verify report.json and radar frames, then schedule it every five minutes without overlapping runs. Use a dedicated output folder. The collector removes timestamped radar PNGs older than four hours. Set `land` only if you provide a matching region.png mask for the zoom-7 tile. Optional place labels use [name, latitude, longitude]. UV is hidden after 20 minutes without a fresh observation.

Open-Meteo receives the regional coordinates. RainViewer receives a tile request. Optional Australian feeds use ARPANSA and the Bureau. Review provider terms and attribution before enabling them. Static files can be accessible without authentication. Keep precise household locations, credentials and camera images out of the feed. Use official alerts for safety decisions.
