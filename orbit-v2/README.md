# Orbit Home 2 preview

This React, TypeScript and Vite client runs beside the original Orbit dashboard. It ships with fictional entity IDs, four example lights and the original public illustrations. The six layouts are Orbit, Pearl, Dune, Ember, Reef and Iris.

## Install alongside Orbit

1. Follow the [original installation guide](../README.md) first. The preview loads the illustrations and Contents editor from the sibling `orbit` web folder. Keep that folder in place.
2. Use a private working copy and a current Node.js LTS release. From the repository root run the commands below. The build needs Node.js only on your development machine.

```sh
cd orbit-v2
npm ci
npm test
npm run build
node smoke.mjs
```

The final command requires Chrome. It intercepts browser requests with simulated data. Run it with the supplied examples before customising them. It checks all six themes at ten widths, navigation, Contents, live updates, group switching, Assist and disconnection.

3. Edit [src/settings.ts](src/settings.ts) in your private copy, then run `npm run build` again. Copy only the **contents** of `dist` to a new folder named `orbit-v2` beside the installed `orbit` folder.
4. In Home Assistant add a Webpage dashboard at `/local/orbit-v2/index.html`. Keep the original dashboard and default unchanged. Open the preview through the same Home Assistant origin so it can use the current session.
5. Check the read-only view first. Use **Appearance** to preview and save a theme in this browser. **Read only → Enable live controls** enables real commands and edits. Reloading or losing the connection locks them again. Home Assistant permissions still apply. A budget app has its own access controls.

## Configure the example

- Use individual light entities. Each group references a subset of the lights list. The first `indoorCount` entries contribute to estimated usage at `watts` per bulb. Daily history uses browser-local midnight and excludes dimming and standby.
- Each pin uses a zero-based light index and horizontal and vertical positions from 0 to 10000. The optional text helper overrides the example string. Replace the illustrated assets only in your private installation.
- Assign current solar power in watts, daily energy, weather, a fan, particulate sensor and optional camera IDs. Camera snapshots load on request. Leave the budget URL blank unless you have a trusted app to open.
- Family uses the optional Family Hub integration from the original guide. Keep using the original for full planning and calendar editing. Contents uses the same per-user inventory and Home Assistant media source as public Orbit. Back up both before testing edits. Verify storage is online before attaching photos.
- For optional [Jarvis](../jarvis/README.md), name an Assist pipeline **Jarvis**. This preview sends text to that pipeline when controls are enabled. Its abilities depend on your agent and exposed devices.
- Servers and Coming up are optional. The server sensor expects a Unix timestamp in the received attribute, docker_ok, and a containers array with name, state and health. The planner expects a timestamp state and an events attribute with day, title, at and a Unix end time named until. No reporter is installed automatically.

All client settings are visible to browsers. Never include secrets, private endpoints or personal records in a public build. Publish neither your customised settings nor your generated assets.

To roll back, switch back to Orbit and remove only the preview Webpage entry. Device actions and saved inventory edits persist.