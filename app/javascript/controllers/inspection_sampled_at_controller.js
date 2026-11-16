import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

// Sampling date of the inspection form: the plants offered by the product
// selector are the ones available at this date (former backend/inspections.js)
export default class extends Controller {
    connect() {
        this.unbind = onJQueryEvents(this.element, 'keyup change dp.change', () => this.update());
    }

    disconnect() {
        this.unbind();
    }

    update() {
        const $ = window.jQuery;
        const unrollElement = $('.inspection_product input.selector-search');
        const unrollRegex = /(unroll\?.*scope.*availables([^&]*)at[^=]*)=([^&]*)/;
        const unrollPath = unrollElement.attr('data-selector').replace(unrollRegex, `$1=${this.element.value}`);
        unrollElement.attr('data-selector', unrollPath);
        unrollElement.trigger('selector:set');
    }
}
