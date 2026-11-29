import { Controller } from '@hotwired/stimulus';
import { on, query, setHTML } from 'lib/dom';
import { eventDetail } from 'lib/ujs';

// Global controller (on the layout body): remote links and forms update the
// page with their response (data-update, data-update-at, data-update-mode,
// data-closest) or redirect to it (data-redirect), send the values of other
// fields (data-with), and selects redirect on change (data-redirect,
// data-use-redirect on options) (former ui.js)
const POSITIONS = {
    top: 'afterbegin',
    bottom: 'beforeend',
    before: 'beforebegin',
    after: 'afterend',
};

export default class extends Controller {
    connect() {
        const bindings = [
            ['ajax:success', '*[data-update]', (event, element) => this.update(element, eventDetail(event)[0])],
            ['ajax:success', '*[data-redirect]', (event) => window.location.replace(eventDetail(event)[0])],
            ['ajax:error', '*[data-update], *[data-redirect]', (event) => {
                const [, status, error] = eventDetail(event);
                // eslint-disable-next-line no-alert
                alert(`AJAX ${status}: ${error}`);
            }],
            ['ajax:before confirm', '*[data-with]', (_event, element) => this.addParams(element)],
            ['change keyup', 'select[data-redirect]', (_event, select) => {
                const url = new URL(select.dataset.redirect, window.location.href);
                url.searchParams.set(select.getAttribute('name') || select.id || 'undefined', select.value);
                window.location.replace(url.toString());
            }],
            ['change keyup', 'select[data-use-redirect]', (_event, select) => {
                const option = select.selectedOptions[0];
                const url = option ? option.dataset.redirect : undefined;
                if (url != null) window.location.replace(url);
            }],
        ];
        const unbinds = bindings.map(([events, selector, handler]) => on(document, events, selector, handler));
        this.unbind = () => unbinds.forEach((unbind) => unbind());
    }

    disconnect() {
        this.unbind();
    }

    update(element, data) {
        let targets;
        if (element.dataset.updateMode === 'closest') {
            const closest = element.closest(element.dataset.update);
            targets = closest ? [closest] : [];
        } else if (element.dataset.closest) {
            const closest = element.closest(element.dataset.closest);
            targets = closest ? query(element.dataset.update, closest) : [];
        } else {
            targets = [...query(element.dataset.update)];
        }
        const position = (element.dataset.updateAt || '').trim().toLowerCase();
        targets.forEach((target) => {
            if (position === 'replace') {
                target.outerHTML = data;
            } else if (POSITIONS[position]) {
                target.insertAdjacentHTML(POSITIONS[position], data);
            } else {
                setHTML(target, data);
            }
        });
    }

    // Values (or contents) of the data-with elements are added to the params
    // of the link, named by their data-parameter-name, name or id
    addParams(element) {
        const params = new URLSearchParams(element.dataset.params || '');
        const container = element.dataset.closest ? element.closest(element.dataset.closest) : document;
        const fields = container ? query(element.dataset.with, container) : [];
        fields.forEach((field) => {
            const name = field.dataset.parameterName || field.getAttribute('name') || field.id;
            if (name != null) params.set(name, field.value || field.innerHTML);
        });
        element.dataset.params = params.toString();
    }
}
