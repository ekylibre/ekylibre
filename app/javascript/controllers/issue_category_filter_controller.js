import { Controller } from '@hotwired/stimulus';
import { nestedItem } from 'lib/nested_fields';

// Issues of a yield observation form (observation and crops issues, in .issues
// containers): an added issue only offers the natures of the category
// selected in select#issue_nature_category (former backend/yield_observations.js)
export default class extends Controller {
    connect() {
        this.listener = (event) => {
            const item = nestedItem(event);
            if (item && event.target.closest('.issues')) this.filter(item);
        };
        document.addEventListener('cocoon:after-insert', this.listener);
    }

    disconnect() {
        document.removeEventListener('cocoon:after-insert', this.listener);
    }

    filter(item) {
        const select = document.querySelector('select#issue_nature_category');
        const category = select && select.selectedOptions[0] ? select.selectedOptions[0].getAttribute('value') : undefined;
        item.querySelectorAll('.issue-category').forEach((element) => { element.innerHTML = category; });
        item.querySelectorAll('select option').forEach((option) => {
            if (option.dataset.category !== category) option.remove();
        });
    }
}
