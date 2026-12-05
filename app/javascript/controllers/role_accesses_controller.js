import { Controller } from '@hotwired/stimulus';
import { ajaxErrorHandler } from 'lib/forms';
import { checkAccesses } from 'controllers/access_controller';
import { selectorDetail, selectorFor } from 'lib/selector';
import http from 'lib/http';

// Role selector of the user form: choosing a role replaces the access rights
// by the role ones (data-refresh-access-control-list URL) (former accesses.js)
export default class extends Controller {
    connect() {
        this.changed = (event) => {
            if (!selectorDetail(event).wasInitializing) this.refresh();
        };
        this.element.addEventListener('selector:change', this.changed);
    }

    disconnect() {
        this.element.removeEventListener('selector:change', this.changed);
    }

    refresh() {
        const url = this.element.dataset.refreshAccessControlList.replace(/ID/g, selectorFor(this.element).value());
        http.get(url).then(({ data }) => {
            document.querySelectorAll('*[data-access]').forEach((access) => access.classList.remove('active'));
            Object.entries(data.rights).forEach(([resource, actions]) => {
                actions.forEach((action) => document.querySelectorAll(`*[data-access='${action}-${resource}']`).forEach((access) => access.classList.add('active')));
            });
            checkAccesses(document.querySelectorAll('*[data-access]'));
        }).catch((error) => ajaxErrorHandler(null, 'error', error.message));
    }
}
