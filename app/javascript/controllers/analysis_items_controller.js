import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

// Items of an analysis (#analysis-items): an indicator added to the analysis
// is disabled in the indicator selector (the add link is hidden when no
// indicator is left), and enabled again when its item is removed (former
// backend/analyses.js)
const isIndicatorInput = (input) => input.id.slice(0, 25) === 'analysis_items_attributes' && input.id.slice(-14) === 'indicator_name';
const selector = () => document.querySelector("select[name='indicator_name']");

export default class extends Controller {
    connect() {
        // jquery_ujs and cocoon trigger their events with jQuery
        this.unbind = [
            onJQueryEvents(this.element, 'ajax:success', (event, item) => this.added(item)),
            onJQueryEvents(this.element, 'cocoon:before-remove', (event, item) => this.removed(item)),
        ];
    }

    disconnect() {
        this.unbind.forEach((unbind) => unbind());
    }

    added(item) {
        const $ = window.jQuery;
        const links = $(this.element).find('.links');
        $(item).children('input').each((_index, input) => {
            if (!isIndicatorInput(input)) return;
            const select = selector();
            [...select.options].forEach((option) => {
                if (option.value !== input.value) return;
                option.setAttribute('hidden', 'true');
                option.setAttribute('disabled', 'true');
                const next = $(select).find('option:not([disabled])').first();
                if (next.length > 0) {
                    if (select.value === input.value) select.value = next.val();
                } else {
                    links.hide();
                }
            });
        });
    }

    removed(item) {
        const $ = window.jQuery;
        item.children('input').each((_index, input) => {
            if (!isIndicatorInput(input)) return;
            const select = selector();
            [...select.options].forEach((option) => {
                if (option.value === input.value) {
                    option.removeAttribute('hidden');
                    option.removeAttribute('disabled');
                }
            });
            const links = $(this.element).find('.links');
            if (links.is(':hidden')) links.show();
        });
    }
}
