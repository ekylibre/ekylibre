import { Controller } from '@hotwired/stimulus';
import { toggle } from 'lib/dom';
import http from 'lib/http';

// Check boxes masking the lettered items (data-mask-lettered-items) or the
// draft items (data-mask-draft-items) of a list: the choice is saved to the
// data-preference-url, and the page is reloaded when it changes (former
// backend/accounts.js and backend/general_ledger.js)
export default class extends Controller {
    connect() {
        this.changed = () => this.toggle(true);
        this.element.addEventListener('change', this.changed);
        this.toggle(false);
    }

    disconnect() {
        this.element.removeEventListener('change', this.changed);
    }

    toggle(changed) {
        const { maskLetteredItems: lettered, maskDraftItems: drafts, preferenceUrl } = this.element.dataset;
        const masked = this.element.checked;
        document.querySelectorAll(lettered || drafts).forEach((list) => toggle(list.querySelectorAll(lettered ? '.lettered-item' : '.draft-item'), !masked));
        http.request({ method: 'patch', url: preferenceUrl, data: new URLSearchParams({ masked }) }).then(() => {
            if (changed) window.location.reload();
        });
    }
}
