import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

// Nature selector of the product nature variant form: the variety select
// offers the varieties compatible with the chosen nature (former
// backend/product_natures.js)
export default class extends Controller {
    connect() {
        // selector:change is triggered with jQuery by the selector widget
        this.unbind = onJQueryEvents(this.element, 'selector:change', () => this.update());
    }

    disconnect() {
        this.unbind();
    }

    update() {
        const $ = window.jQuery;
        const id = $(this.element).selector('value');
        $.getJSON(`/backend/product_natures/${id}/compatible_varieties`, (data) => {
            const select = $('select#product_nature_variant_variety');
            select.find('option').remove();
            select.append(data.data.map((variety) => new Option(variety.human_name, variety.name)));
        });
    }
}
