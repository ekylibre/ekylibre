import { Controller } from '@hotwired/stimulus';
import { setUpVisualization, visualizationFor } from 'lib/visualization';
import http from 'lib/http';
import L from 'leaflet';

// Map of the element (data-visualization, see VisualizationsHelper) with the
// ui.visualization widget (lib/visualization). With the refresh-locations
// class, its sensors markers follow their last locations every 10 seconds
// (former loader of visualization.js)
const REFRESH_DELAY = 10000;

export default class extends Controller {
    connect() {
        setUpVisualization(this.element);
        if (this.element.classList.contains('refresh-locations')) this.scheduleRefresh();
    }

    disconnect() {
        window.clearTimeout(this.refreshTimeout);
    }

    scheduleRefresh() {
        this.refreshTimeout = window.setTimeout(() => this.updateSensorLocations(), REFRESH_DELAY);
    }

    updateSensorLocations() {
        const sensorLayer = Array.from(visualizationFor(this.element).layrs()).filter((layer) => layer.name === 'sensors')[0];
        const layers = Object.values(sensorLayer.overlay._layers);
        const markers = layers.filter((layer) => layer.sensorId);
        const shadows = layers.filter((layer) => layer.markerSensorId);
        http.get('/backend/sensors/last_locations').then(({ data }) => {
            Object.keys(data).forEach((sensorId) => {
                const marker = markers.find((layer) => layer.sensorId === parseInt(sensorId, 10));
                const shadow = shadows.find((layer) => layer.markerSensorId === parseInt(sensorId, 10));
                const position = new L.LatLng(data[sensorId].coordinates[1], data[sensorId].coordinates[0]);
                if (marker != null && shadow != null && !marker.getLatLng().equals(position)) {
                    marker.setLatLng(position);
                    shadow.setLatLng(position);
                }
            });
        });
        this.scheduleRefresh();
    }
}
