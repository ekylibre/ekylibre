import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

// Links of the page showing the annotation field given by data-annotate,
// looked for in the closest data-use-closest element (former backend/trade.js)
export default class extends Controller {
    connect() {
        this.unbind = onJQueryEvents(this.element, 'click', (event) => {
            const $ = window.jQuery;
            const link = $(event.currentTarget);
            const scope = link.data('use-closest') ? link.closest(link.data('use-closest')) : $('html');
            link.hide();
            const annotation = scope.find(link.data('annotate'));
            annotation.show();
            window.autosize(annotation.find('textarea').focus());
            return false;
        }, 'a[data-annotate]');
    }

    disconnect() {
        this.unbind();
    }
}
