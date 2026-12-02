import { Controller } from '@hotwired/stimulus';
import { enableDatePicker, enableDatetimePicker, enableDateRangePicker, enableTimePicker } from 'lib/flatpickr';

// Global controller (on the layout body): date, datetime, time and date range
// inputs get their flatpickr picker, including the ones inserted later (nested
// forms, dialogs, asynchronous contents) (former form/dates.js)
const PICKERS = {
    "input[type='date']": enableDatePicker,
    "input[type='datetime']": enableDatetimePicker,
    "input[type='time']": enableTimePicker,
    "input[type='daterange']": enableDateRangePicker,
};

export default class extends Controller {
    connect() {
        this.enable(this.element);
        this.observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => mutation.addedNodes.forEach((node) => {
                if (node.nodeType === Node.ELEMENT_NODE) this.enable(node);
            }));
        });
        this.observer.observe(this.element, { childList: true, subtree: true });
    }

    disconnect() {
        this.observer.disconnect();
    }

    enable(root) {
        Object.entries(PICKERS).forEach(([selector, enable]) => {
            if (root.matches(selector)) enable(root);
            root.querySelectorAll(selector).forEach((input) => enable(input));
        });
    }
}
