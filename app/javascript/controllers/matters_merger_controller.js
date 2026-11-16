import { Controller } from '@hotwired/stimulus';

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
        const $ = window.jQuery;
        if (input.checked) {
            this.selected.push(input.value);
        } else {
            this.selected.splice(this.selected.indexOf(input.value), 1);
        }
        if (this.selected.length <= 1) {
            $(this.element).hide();
            return;
        }
        $.ajax('/backend/receptions/mergeable_matters', {
            type: 'get',
            data: { selected: this.selected },
            dataType: 'json',
            success: (data) => {
                if (data) {
                    $('.merge-matter-btn').attr('href', `/backend/receptions/merge_matters?id=${this.selected}`);
                    $(this.element).show();
                } else {
                    $(this.element).hide();
                }
            },
        });
    }
}
