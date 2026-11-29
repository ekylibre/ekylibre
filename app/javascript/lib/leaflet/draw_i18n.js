// Texts of Leaflet.draw, once the translations are loaded (on each page
// load, as the former map_draw_i18n.js)
import L from 'leaflet';
import { I18n } from 'services/i18n';

document.addEventListener('turbo:load', () => {
    L.drawLocal = I18n.t('front-end.leaflet');
});
