// Settings for the dashboard. Nothing secret goes in this file.
window.HOUSE_CONFIG = {
  // Text in the menu and page header
  brand: 'HOME',
  brandSub: 'LOCAL DASHBOARD',
  title: 'The house, right now.',
  eyebrow: '',            // small line above the title, e.g. 'MY STREET / MY TOWN' (leave empty to hide)

  // Your Home Assistant address. Leave empty when this page is served by Home Assistant itself
  // (for example from /config/www), because it then uses the address it was loaded from.
  haUrl: '',

  // Your location, used to show the day/night cycle before Home Assistant connects.
  // Once connected, the location set in Home Assistant is used instead.
  lat: 51.48,
  lon: 0,

  // Display preferences. Leave empty to follow the browser and Home Assistant.
  locale: '',             // e.g. 'en-AU', 'en-US', 'de-DE'
  currency: '',           // e.g. 'AUD', 'USD', 'EUR' (defaults to your Home Assistant currency)
  tempUnit: 'auto',       // 'auto' (follow Home Assistant), 'C' or 'F'

  // Live view stops by itself after this many minutes, to save battery cameras
  cameraMinutes: 5,

  // Solar strip on the House page: "energy today" is refreshed every N minutes between these hours
  // (24-hour clock), then holds the day total overnight. Power is always live.
  solar: { refreshMinutes: 5, fromHour: 5, toHour: 19 }
};
