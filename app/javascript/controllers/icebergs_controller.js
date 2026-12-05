import { Controller } from '@hotwired/stimulus';
import { Iceberg } from 'lib/iceberg';
import { onPageLoad } from 'lib/page_load';
import { nestedItem } from 'lib/nested_fields';

// Global controller (on the layout body): the data-iceberg items of the page
// and the ones inserted in its lists (table.list) are icebergs (former
// cocoon/iceberg.js)
export default class extends Controller {
    connect() {
        this.cancelSetUp = onPageLoad(() => this.setUp());
        this.inserted = (event) => {
            if (!event.target.closest('table.list')) return;
            const inserted = nestedItem(event);
            if (inserted != null) new Iceberg(inserted, 'add');
            document.querySelectorAll('*[data-unit-name]').forEach((item) => {
                item.querySelectorAll('.item-population-unit-name').forEach((unit) => { unit.innerHTML = item.getAttribute('data-unit-name'); });
            });
        };
        // Before the other handlers of the insertion (like the reconciliation
        // filling the inserted items)
        document.addEventListener('cocoon:after-insert', this.inserted, true);
    }

    disconnect() {
        this.cancelSetUp();
        document.removeEventListener('cocoon:after-insert', this.inserted, true);
    }

    setUp() {
        document.querySelectorAll('*[data-iceberg]').forEach((line) => new Iceberg(line, line.dataset.displayItemsForm !== undefined ? 'add' : undefined));
    }
}
