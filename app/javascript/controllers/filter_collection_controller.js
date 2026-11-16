import { Controller } from '@hotwired/stimulus';

// Input reloading the options of a select (data-filter-collection selector,
// whose data-filter-collection-url answers JavaScript) as the user types
// (former form/filter.js, account form)
export default class extends Controller {
    filter() {
        const $ = window.jQuery;
        const select = $(this.element.dataset.filterCollection);
        $.ajax(select.data('filter-collection-url'), { type: 'GET', data: { filter_value: this.element.value } });
    }
}
