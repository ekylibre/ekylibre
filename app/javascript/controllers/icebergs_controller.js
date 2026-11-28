import { Controller } from '@hotwired/stimulus';
import { Iceberg } from 'lib/iceberg';
import { onPageLoad } from 'lib/page_load';

// Global controller (on the layout body): the data-iceberg items of the page
// and the ones inserted in its lists (table.list, before the other handlers
// of the insertion, like the reconciliation filling them) are icebergs
// (former cocoon/iceberg.js)
export default class extends Controller {
    connect() {
        this.cancelSetUp = onPageLoad(() => this.setUp());
    }

    disconnect() {
        this.cancelSetUp();
        if (this.lists) this.lists.off('.icebergs');
    }

    setUp() {
        const $ = window.jQuery;
        $('*[data-iceberg]').each((_index, line) => new Iceberg($(line), $(line).data('display-items-form') !== undefined ? 'add' : undefined));
        this.lists = $('table.list').on('cocoon:after-insert.icebergs', (_event, inserted) => {
            if (inserted != null) new Iceberg($(inserted), 'add');
            $('*[data-unit-name]').each((_index, item) => $(item).find('.item-population-unit-name').html($(item).attr('data-unit-name')));
        });
    }
}
