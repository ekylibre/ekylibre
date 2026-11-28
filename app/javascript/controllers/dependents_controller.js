import { Controller } from '@hotwired/stimulus';
import { handleRemote } from 'lib/ujs';
import { onJQueryEvents } from 'lib/jquery_events';

// Field refreshing its dependent elements (data-dependents selector) when it
// changes: each dependent is reloaded as a jquery_ujs remote element from its
// data-refresh or data-refresh-url URL (former form/dependents.js)
export default class extends Controller {
    connect() {
        // Selector and emulated changes are triggered with jQuery; keypress
        // compensates for changes made with the keyboard on selects
        const events = this.element.tagName === 'SELECT' ? 'change emulated:change selector:change keypress' : 'change emulated:change selector:change';
        this.unbind = onJQueryEvents(this.element, events, () => this.refresh());
    }

    disconnect() {
        this.unbind();
    }

    refresh() {
        const $ = window.jQuery;
        const element = $(this.element);
        if (element.val() === null || element.val() === undefined) return false;
        $(element.data('dependents')).each((index, item) => {
            const dependent = $(item);
            if (dependent.attr('href') == null) {
                if (dependent.data('refresh') != null) {
                    dependent.attr('href', dependent.data('refresh'));
                } else if (dependent.data('refresh-url') != null) {
                    dependent.attr('href', dependent.data('refresh-url'));
                }
            }
            if (!dependent.attr('data-update')) dependent.attr('data-update', 'self');
            handleRemote(dependent);
        });
        return true;
    }
}
