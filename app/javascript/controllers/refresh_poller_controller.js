import { Controller } from '@hotwired/stimulus';
import http from 'lib/http';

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
        const archives = document.querySelectorAll('span.signature-trigger').length;
        http.get(`${this.element.dataset.url}?archives=${archives}`, { headers: { Accept: 'text/html, */*; q=0.01' } }).then(({ data }) => {
            if (this.element.isConnected) this.element.outerHTML = data;
        });
    }
}
