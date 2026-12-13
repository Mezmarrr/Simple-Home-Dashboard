# Solar panel strip

A strip across the top of the house picture shows:

- **Solar now**: current output, live, with a bar showing it against your inverter size and a sun that glows brighter as output rises.
- **Energy today**: kWh generated so far.

## Setup

1. Make sure your inverter's power and daily-energy readings exist as sensors in Home Assistant (for example through the official integration for your inverter, or MQTT).
2. Open **Connect**. After connecting, step 4 (**Solar panels**) shows two dropdowns, filled in automatically when the sensors can be guessed from their names and units. Correct them if needed:
   - *Solar power now*: a sensor in W or kW
   - *Solar energy today*: a sensor in Wh, kWh or MWh that resets each day
3. Enter your **inverter size in kW** (for example `5`) so the bar and percentage make sense.

Units are converted for you. Power shows in W below 1 kW and in kW above it.

## How often it updates

- **Power** follows Home Assistant live: the strip changes the moment the sensor does.
- **Energy today** refreshes on a schedule, **every 5 minutes between 5 am and 7 pm** (local time). One last reading is taken as the window closes at 7 pm, and that day total is held overnight, so the figure does not drop to zero at midnight. It starts refreshing again at 5 am.

Change this in `public/config.js`:

```js
solar: { refreshMinutes: 5, fromHour: 5, toHour: 19 }
```

If your sensor itself only updates every few minutes (typical for Bluetooth or MQTT inverter tools), the strip simply shows each new value as it arrives. At night, when the inverter sleeps and its sensors become unavailable, the strip shows "Not generating right now".

## Troubleshooting

- *Strip says "Choose your solar sensors in Setup"*: no matching sensor was found. Pick them manually in step 4. If your sensor is not listed under *Matching units*, check its unit in Home Assistant (Developer tools, States) and look under *Other sensors*.
- *Percentage looks wrong*: set the inverter size to the inverter's **AC** rating, not the panel size.
