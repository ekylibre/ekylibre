import { Controller } from '@hotwired/stimulus';
import { onDocumentEvents } from 'lib/document_events';

// Global controller (on the layout body): remote links and forms update the
// page with their response (data-update, data-update-at, data-update-mode,
// data-closest) or redirect to it (data-redirect), send the values of other
// fields (data-with), and selects redirect on change (data-redirect,
// data-use-redirect on options) (former ui.js)
const POSITIONS = {
    top: 'prepend',
    bottom: 'append',
    before: 'before',
    after: 'after',
    replace: 'replaceWith',
};

export default class extends Controller {
    connect() {
        this.unbind = onDocumentEvents([
            ['ajax:success', '*[data-update]', (event, data) => this.update(event.currentTarget, data)],
            ['ajax:success', '*[data-redirect]', (_event, data) => window.location.replace(data)],
            ['ajax:error', '*[data-update], *[data-redirect]', (_event, _request, status, error) => {
                // eslint-disable-next-line no-alert
                alert(`AJAX ${status}: ${error}`);
            }],
            ['ajax:before confirm', '*[data-with]', (event) => this.addParams(event.currentTarget)],
            ['change keyup', 'select[data-redirect]', (event) => {
                const select = window.jQuery(event.currentTarget);
                const params = { [select.attr('name') || select.attr('id') || 'undefined']: select.val() };
                window.location.replace(window.jQuery.buildURL(select.data('redirect'), params));
            }],
            ['change keyup', 'select[data-use-redirect]', (event) => {
                const url = window.jQuery(event.currentTarget).find(':selected').data('redirect');
                if (url != null) window.location.replace(url);
            }],
        ]);
    }

    disconnect() {
        this.unbind();
    }

    update(element, data) {
        const $ = window.jQuery;
        const link = $(element);
        let target;
        if (link.data('update-mode') === 'closest') {
            target = link.closest(link.data('update')).first();
        } else if (link.data('closest')) {
            target = link.closest(link.data('closest')).find(link.data('update'));
        } else {
            target = $(link.data('update'));
        }
        target[POSITIONS[$.trim(link.data('update-at')).toLowerCase()] || 'html'](data);
    }

    // Values (or contents) of the data-with elements are added to the params
    // of the link, named by their data-parameter-name, name or id
    addParams(element) {
        const $ = window.jQuery;
        const link = $(element);
        const params = $.unparam(link.data('params'));
        const fields = link.data('closest') ? link.closest(link.data('closest')).find(link.data('with')) : $(link.data('with'));
        fields.each((_index, field) => {
            const name = $(field).data('parameter-name') || $(field).attr('name') || $(field).attr('id');
            if (name != null) params[name] = $(field).val() || $(field).html();
        });
        link.data('params', $.param(params));
        return true;
    }
}
