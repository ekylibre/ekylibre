import L from 'leaflet';
L.Control.Attribution.include({
  options: {
    position: "bottomright",
    prefix: `<a href='http://leafletjs.com' title="${L.drawLocal.interactive_maps}">Leaflet</a>`,
  },
});
