import { Controller } from '@hotwired/stimulus';

// Map of geometries (data-map: box, background, geometries with their link,
// view bounding box), see Backend::MapsHelper (former maps.js)
export default class extends Controller {
    connect() {
        const $ = window.jQuery;
        const { L } = window;
        const element = $(this.element);
        if (element.prop('mapLoaded') === true) return;
        const options = element.data('map');
        if (options.box) {
            if (options.box.height) element.height(options.box.height);
            if (options.box.width) element.width(options.box.width);
        }
        element.css({ display: 'block' });
        const map = L.map(this.element, { maxZoom: 25, scrollWheelZoom: false, zoomControl: false, attributionControl: true });
        element.prop('map', map);
        if (options.background != null) {
            const { attribution, minZoom, maxZoom, subdomains } = options.background;
            const layerOptions = Object.fromEntries(Object.entries({ attribution, minZoom, maxZoom, subdomains }).filter(([, value]) => value != null));
            L.tileLayer(options.background.url, layerOptions).addTo(map);
        } else {
            L.tileLayer.provider('OpenStreetMap.HOT').addTo(map);
        }
        $.each(options.geometries, (_index, geometry) => {
            if (!geometry.shape) return;
            const layer = L.GeoJSON.geometryToLayer(geometry.shape).setStyle({ weight: 2 });
            if (geometry.url) layer.on('click', () => window.location.assign(geometry.url));
            layer.addTo(map);
        });
        map.addControl(new L.Control.Scale({ imperial: false, maxWidth: 200 }));
        if (options.view && options.view.boundingBox) map.fitBounds(L.latLngBounds(options.view.boundingBox));
        element.prop('mapLoaded', true);
    }
}
