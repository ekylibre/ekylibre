import { Controller } from '@hotwired/stimulus';
import { turboStream } from 'lib/http';
import { query } from 'lib/dom';

// Input reloading the options of a select (data-filter-collection selector,
// whose data-filter-collection-url answers a Turbo Stream) as the user types
// (former form/filter.js, account form); a pending request is aborted by the
// next one
export default class extends Controller {
    filter() {
        const select = query(this.element.dataset.filterCollection)[0];
        if (!select) return;
        if (this.request) this.request.abort();
        this.request = new AbortController();
        turboStream(select.dataset.filterCollectionUrl, { params: { filter_value: this.element.value }, signal: this.request.signal }).catch(() => {});
    }
}
