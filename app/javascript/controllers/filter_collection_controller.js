import { Controller } from '@hotwired/stimulus';

// Input reloading the options of a select (data-filter-collection selector,
// whose data-filter-collection-url answers a Turbo Stream) as the user types
// (former form/filter.js, account form); a pending request is aborted by the
// next one
export default class extends Controller {
    filter() {
        const $ = window.jQuery;
        const select = $(this.element.dataset.filterCollection);
        if (this.request) this.request.abort();
        this.request = $.ajax(select.data('filter-collection-url'), { type: 'GET', dataType: 'script', data: { filter_value: this.element.value } });
    }
}
