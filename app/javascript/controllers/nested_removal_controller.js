import { Controller } from '@hotwired/stimulus';
import { nestedItem } from 'lib/nested_fields';

// Global controller (on the layout body): removed nested items get the
// removed-nested-fields class instead of nested-fields, so that they are not
// counted anymore (former cocoon_ext.js)
export default class extends Controller {
    connect() {
        this.listener = (event) => {
            const item = nestedItem(event);
            if (item && item.classList.contains('nested-fields')) item.classList.replace('nested-fields', 'removed-nested-fields');
        };
        document.addEventListener('cocoon:before-remove', this.listener);
    }

    disconnect() {
        document.removeEventListener('cocoon:before-remove', this.listener);
    }
}
