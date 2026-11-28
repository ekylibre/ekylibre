// Texts of Leaflet.draw, once the translations are loaded (on each page
// load, as the former map_draw_i18n.js)
document.addEventListener('turbo:load', () => {
    window.L.drawLocal = window.I18n.t('front-end.leaflet');
});
