import { Controller } from '@hotwired/stimulus';

// Link inserting its data-insert text at the cursor of the fields matching
// data-insert-into (mailing of listings, former text_editor.js)
export default class extends Controller {
    insert(event) {
        event.preventDefault();
        event.stopPropagation();
        const text = window.jQuery(this.element).data('insert');
        document.querySelectorAll(this.element.dataset.insertInto).forEach((input) => {
            input.focus();
            const { selectionStart: start, selectionEnd: end } = input;
            const selected = input.value.substring(start, end);
            const inserted = selected.length > 0 ? selected : text;
            input.value = input.value.substr(0, start) + inserted + input.value.substr(end);
            const position = start + inserted.length;
            input.selectionStart = position;
            input.selectionEnd = position;
        });
    }
}
