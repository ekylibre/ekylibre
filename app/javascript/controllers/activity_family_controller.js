import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

// Family select of the new activity form, when no family is chosen yet: the
// "valid" link (#activity_family_submit) is enabled once a family is chosen,
// and opens the form of this family (former
// backend/activities/activity_family_form.js)
export default class extends Controller {
    connect() {
        const $ = window.jQuery;
        if (!this.element.closest('form#new_activity') || $(this.element).val() !== '') return;
        this.submit = $(this.element).closest('form').find('#activity_family_submit');
        this.submitHref = this.submit.attr('href');
        this.unbind = onJQueryEvents(this.element, 'change', (event) => this.update(event.target.value));
    }

    disconnect() {
        if (this.unbind) this.unbind();
    }

    update(family) {
        if (family != null && family !== '') {
            this.submit.attr('href', `${this.submitHref}&family=${family}`);
            this.submit.attr('disabled', false);
        } else {
            this.submit.attr('disabled', true);
        }
    }
}
