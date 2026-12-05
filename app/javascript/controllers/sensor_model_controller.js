import { Controller } from '@hotwired/stimulus';
import { turboStream } from 'lib/http';
import { query } from 'lib/dom';

// Model select of the sensor form: sends the chosen vendor and model to
// data-sensor-url (former backend/sensors.js)
export default class extends Controller {
    connect() {
        this.send = this.send.bind(this);
        this.element.addEventListener('change', this.send);
    }

    disconnect() {
        this.element.removeEventListener('change', this.send);
    }

    send() {
        const parent = query(this.element.dataset.sensorParent)[0];
        if (!parent || !parent.value || !this.element.value) return;
        turboStream(this.element.dataset.sensorUrl, { params: { vendor_euid: parent.value, model_euid: this.element.value, id: this.element.dataset.sensorId } });
    }
}
