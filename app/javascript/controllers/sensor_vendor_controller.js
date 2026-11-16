import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

// Vendor select of the sensor form: loads the models of the vendor in the
// model select (data-sensor-target) from data-sensor-url (former
// backend/sensors.js)
export default class extends Controller {
    connect() {
        this.unbind = onJQueryEvents(this.element, 'change', () => this.load());
        this.load();
    }

    disconnect() {
        this.unbind();
    }

    load() {
        const $ = window.jQuery;
        const element = $(this.element);
        const target = $(element.data('sensor-target'));
        if (element.val() == null) return;
        $.ajax({
            url: element.data('sensor-url'),
            data: { vendor_euid: element.val() },
            success(data) {
                target.html('');
                $.each(data, (index, model) => $('<option></option>').val(model[1]).html(model[0]).appendTo(target));
                target.prop('disabled', false);
                target.trigger('change');
            },
            error() {
                console.error('No model found');
            },
        });
    }
}
