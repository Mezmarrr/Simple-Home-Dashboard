// Example entity IDs only. Customise a private copy before building.
const lights = [
  "light.example_one",
  "light.example_two",
  "light.example_three",
  "light.example_four",
];
export const settings = {
  idle: 0,
  calendars: [["calendar.example", "Example", "#b3dedc"]] as [
    string,
    string,
    string,
  ][],
  lights,
  indoorCount: 3,
  watts: 8,
  groups: {
    Lounge: lights.slice(0, 2),
    Studio: lights.slice(2, 3),
    Outdoor: lights.slice(3),
  },
  pins: "v1|0:2600,3200|1:4550,3200|2:6900,6900|3:9200,4400",
  mapId: "input_text.example_pins",
  power: "sensor.example_generation",
  solar: "sensor.example_daily_energy",
  weather: "weather.example",
  fan: "fan.example",
  particles: "sensor.example_pm25",
  cameras: ["camera.example"] as string[],
  budget: "",
  server: "sensor.example_server",
  planner: "sensor.example_planner",
};
