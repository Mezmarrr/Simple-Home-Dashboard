# Cameras

Any `camera.*` entity in Home Assistant can be shown. Tick the ones you want on **Connect**, step 3, and they appear on the **Cameras** page.

## How live view works

1. **WebRTC** through Home Assistant's built-in streaming (go2rtc): low latency, with sound (use the Sound button).
2. If that is not available for the camera, the dashboard **falls back** to a basic still-image stream, and tells you.

If you always land on the fallback, check that WebRTC streaming works for the camera in Home Assistant's own camera dialog. On Container and Core installs go2rtc may need to be set up separately.

## Battery cameras

Battery cameras sleep to save power, so live view starts **only when you tap a camera**, can take up to ~20 seconds to wake, and stops when you leave the page, switch tabs or after the timeout (`cameraMinutes` in `config.js`).

## Reolink tips

The Reolink integration creates several entities per camera, with names like *Fluent* and *Clear* (and snapshot variants). Tick *Fluent* for quick starts and *Clear* for sharper video. Battery cameras behind a Reolink Home Hub are added through the hub.
