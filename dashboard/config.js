// Public defaults. Keep this file free of credentials and personal information.
window.HOUSE_CONFIG = {
  // Optional. Use the entity ID of a dedicated local conversation agent.
  jarvis: {enabled: false, agent: ''},
  brand: 'ORBIT', brandSub: 'HOME DASHBOARD', title: 'Home overview',
  currency: 'USD', cameraMinutes: 5,
  solar: {refreshMinutes: 5, fromHour: 5, toHour: 19},
  metrics: ['CPU', 'Memory', 'Storage', 'Network', 'Service 1', 'Service 2', 'Service 3', 'Service 4'],
  // Name, left, top, width, height in a 1600 by 1000 drawing.
  rooms: [
    ['Lounge', 240, 180, 660, 380],
    ['Kitchen', 900, 180, 460, 380],
    ['Bedroom', 240, 560, 500, 260],
    ['Bath', 740, 560, 240, 260],
    ['Studio', 980, 560, 380, 260]
  ]
};

// Replace these display defaults on your installed copy only.
// Leave weather empty to discover a weather entity. Set idle to 0 to disable.
// Member labels and Immich settings belong in orbit-family.json outside www.
window.familyPlanner = {idle: 120, weather: ''};
