import { Controller } from '@hotwired/stimulus';
import { hide, show } from 'lib/dom';
import http from 'lib/http';

// Matters list: when several mergeable matters are checked, shows the button
// merging them (former backend/matters.js)
export default class extends Controller {
    connect() {
        this.selected = [];
        this.listener = (event) => {
            if (event.target.matches('#matters-list td > input[data-list-selector]')) this.toggle(event.target);
        };
        document.addEventListener('click', this.listener);
    }

    disconnect() {
        document.removeEventListener('click', this.listener);
    }

    toggle(input) {
        if (input.checked) {
            this.selected.push(input.value);
        } else {
            this.selected.splice(this.selected.indexOf(input.value), 1);
        }
        if (this.selected.length <= 1) {
            hide(this.element);
            return;
        }
        http.get('/backend/receptions/mergeable_matters', { params: { selected: this.selected } }).then(({ data }) => {
            if (data) {
                document.querySelectorAll('.merge-matter-btn').forEach((button) => button.setAttribute('href', `/backend/receptions/merge_matters?id=${this.selected}`));
                show(this.element);
            } else {
                hide(this.element);
            }
        });
    }
}
