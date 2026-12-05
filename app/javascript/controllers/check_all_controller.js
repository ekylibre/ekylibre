import { Controller } from '@hotwired/stimulus';

// "check_all" check box (un)checking the "check" check boxes of its
// [data-checkable] container, by clicking them so their own handlers run
// (former form/toggle.js)
export default class extends Controller {
    toggle(event) {
        const master = event.target;
        if (master.type !== 'checkbox' || master.name !== 'check_all') return;
        this.element.querySelectorAll("input[type='checkbox'][name='check']").forEach((checkbox) => {
            if (checkbox.checked !== master.checked) checkbox.click();
        });
    }
}
