import { Controller } from '@hotwired/stimulus';

// Family select of the new activity form, when no family is chosen yet: the
// "valid" link (#activity_family_submit) is enabled once a family is chosen,
// and opens the form of this family (former
// backend/activities/activity_family_form.js)
export default class extends Controller {
    connect() {
        const form = this.element.closest('form#new_activity');
        if (!form || this.element.value !== '') return;
        this.submit = form.querySelector('#activity_family_submit');
        if (!this.submit) return;
        this.submitHref = this.submit.getAttribute('href');
        this.update = (event) => this.changed(event.target.value);
        this.element.addEventListener('change', this.update);
    }

    disconnect() {
        if (this.update) this.element.removeEventListener('change', this.update);
    }

    changed(family) {
        if (family != null && family !== '') {
            this.submit.setAttribute('href', `${this.submitHref}&family=${family}`);
            this.submit.removeAttribute('disabled');
        } else {
            this.submit.setAttribute('disabled', 'disabled');
        }
    }
}
