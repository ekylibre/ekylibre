import { Controller } from '@hotwired/stimulus';
import { numericalValue } from 'lib/calcul';
import { on, query } from 'lib/dom';
import { nestedItem } from 'lib/nested_fields';
import { selectorFor } from 'lib/selector';

// Global controller (on the layout body), for journal entry and bank
// statement items (former ui.js):
// - input[data-add-item-unless]: when left with a value while the
//   data-add-item-unless element is not valid (and its data-toggled-by
//   checkbox is checked), a new item is added and filled from
//   data-fill-item-with ("<field>=><scope>@<field>,…")
// - input[data-exclusive-nullify]: when filled, the other fields (in
//   data-use-closest) are emptied
export default class extends Controller {
    connect() {
        const unbindAdd = on(document, 'focusout', 'input[data-add-item-unless]', (_event, input) => this.addItem(input));
        const unbindNullify = on(document, 'keyup', 'input[data-exclusive-nullify]', (_event, input) => {
            const scope = input.dataset.useClosest ? input.closest(input.dataset.useClosest) : document.documentElement;
            if (numericalValue(input) !== 0 && scope) query(input.dataset.exclusiveNullify, scope).forEach((field) => { field.value = ''; });
        });
        this.unbind = () => { unbindAdd(); unbindNullify(); };
    }

    disconnect() {
        this.unbind();
    }

    addItem(input) {
        const valid = query(input.dataset.addItemUnless)[0];
        if (numericalValue(input) === 0 || (valid && valid.classList.contains('valid'))) return;
        if (input.dataset.toggledBy !== undefined) {
            const toggle = query(input.dataset.toggledBy)[0];
            if (!toggle || !toggle.checked) return;
        }
        document.addEventListener('cocoon:after-insert', (event) => {
            const newRow = nestedItem(event);
            if (!newRow) return;
            input.dataset.fillItemWith.split(',').map((pair) => pair.split('=>')).forEach(([toField, from]) => {
                const [scope, fromSelector] = from.split('@');
                const container = input.closest(scope);
                const fromField = container ? query(fromSelector, container)[0] : null;
                const fromValue = fromField ? fromField.value : null;
                const target = query(toField, newRow)[0];
                if (!target) return;
                if (target.parentElement.classList.contains('selector') && fromValue !== null) {
                    selectorFor(target).value(fromValue);
                } else if (fromField) {
                    target.value = fromValue.length < 1 || Number.isNaN(Number(fromValue)) ? fromValue : numericalValue(fromField);
                }
            });
        }, { once: true });
        document.querySelectorAll('a[data-association-insertion-node]').forEach((link) => link.click());
    }
}
