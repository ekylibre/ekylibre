import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

// Model select of the sensor form: sends the chosen vendor and model to
// data-sensor-url (former backend/sensors.js)
export default class extends Controller {
    connect() {
        // the vendor controller triggers change with jQuery after loading models
        this.unbind = onJQueryEvents(this.element, 'change', () => this.send());
    }

    disconnect() {
        this.unbind();
    }

    send() {
        const $ = window.jQuery;
        const element = $(this.element);
        const parent = $(element.data('sensor-parent'));
        if (!parent.val() || !element.val()) return;
        $.ajax({
            url: element.data('sensor-url'),
            dataType: 'script',
            data: { vendor_euid: parent.val(), model_euid: element.val(), id: element.data('sensor-id') },
        });
    }
}
