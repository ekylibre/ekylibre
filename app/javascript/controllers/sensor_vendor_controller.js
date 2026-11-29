import { Controller } from '@hotwired/stimulus';
import { dispatch, query } from 'lib/dom';
import http from 'lib/http';

// Vendor select of the sensor form: loads the models of the vendor in the
// model select (data-sensor-target) from data-sensor-url (former
// backend/sensors.js)
export default class extends Controller {
    connect() {
        this.load = this.load.bind(this);
        this.element.addEventListener('change', this.load);
        this.load();
    }

    disconnect() {
        this.element.removeEventListener('change', this.load);
    }

    load() {
        const targets = query(this.element.dataset.sensorTarget);
        if (this.element.value == null) return;
        http.get(this.element.dataset.sensorUrl, { params: { vendor_euid: this.element.value } }).then(({ data }) => {
            targets.forEach((target) => {
                target.innerHTML = '';
                data.forEach((model) => {
                    const option = document.createElement('option');
                    option.value = model[1];
                    option.innerHTML = model[0];
                    target.append(option);
                });
                target.disabled = false;
                dispatch(target, 'change');
            });
        }).catch(() => console.error('No model found'));
    }
}
