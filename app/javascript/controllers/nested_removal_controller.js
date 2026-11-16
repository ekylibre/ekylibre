import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

// Global controller (on the layout body): nested items removed by cocoon get
// the removed-nested-fields class instead of nested-fields, so that they are
// not counted anymore (former cocoon_ext.js)
export default class extends Controller {
    connect() {
        this.unbind = onJQueryEvents(document, 'cocoon:before-remove', (event, item) => {
            if (item && item.hasClass('nested-fields')) item.removeClass('nested-fields').addClass('removed-nested-fields');
            return true;
        });
    }

    disconnect() {
        this.unbind();
    }
}
