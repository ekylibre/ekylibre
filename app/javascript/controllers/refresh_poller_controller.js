import { Controller } from '@hotwired/stimulus';

// Element replaced every 4 seconds by the content of its data-url
// (import and financial year closure progresses), with the number of
// signature triggers of the page as archives parameter (former
// backend/imports.js)
const DELAY = 4000;

export default class extends Controller {
    connect() {
        this.interval = window.setInterval(() => this.refresh(), DELAY);
    }

    disconnect() {
        window.clearInterval(this.interval);
    }

    refresh() {
        const $ = window.jQuery;
        const element = $(this.element);
        const signatureDetails = $('span.signature-trigger').length;
        $.ajax({
            url: `${element.data('url')}?archives=${signatureDetails}`,
            success: (data) => element.replaceWith(data),
        });
    }
}
