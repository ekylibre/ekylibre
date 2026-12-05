import { Controller } from '@hotwired/stimulus';
import { disableSelectorInput, markNonCompliant, openReconciliationModal, refreshState } from 'lib/reconciliation';
import { nestedItem } from 'lib/nested_fields';
import { detailOf, on } from 'lib/dom';

// Reception or purchase invoice form reconciled with purchase orders or
// receptions: badges, non compliant items, reconciliation modal, opened on
// load when the form is prefilled from a list selection (former
// backend/purchase_process/reconciliation.js)
export default class extends Controller {
    static values = { openWith: String };

    connect() {
        this.unbinds = [
            on(this.element, 'change', '#reception_late_delivery', (_event, input) => {
                const form = input.closest('.reception-form');
                if (form) form.classList.toggle('reception-form--late', input.checked);
                refreshState();
            }),
            on(this.element, 'change', '.reception-item-non-compliant', (_event, input) => markNonCompliant(input.closest('tbody.nested-fields'), input)),
            // Variants of reconciled items cannot be changed
            on(this.element, 'cocoon:after-insert', (event) => {
                const inserted = nestedItem(event) || event.target;
                const body = inserted.matches('tbody') ? inserted : inserted.closest('tbody');
                if (body && body.querySelector('.nested-item-form[data-item-id]')) disableSelectorInput(body.querySelectorAll('input[id*="variant"]'));
            }),
            on(this.element, 'cocoon:after-remove', () => refreshState()),
            on(this.element, 'iceberg:cancelled iceberg:validated', (event) => {
                markNonCompliant((detailOf(event) || {}).line);
                refreshState();
            }),
            on(this.element, 'click', '#showReconciliationModal', (event) => openReconciliationModal(event.target.closest('form'))),
            on(this.element, 'selector:change', '.reception_sender .field-controls .selector, .purchase_invoice_supplier .field-controls .selector', () => {
                document.querySelectorAll('#showReconciliationModal').forEach((button) => button.classList.remove('disabled'));
            }),
        ];
        if (this.openWithValue && new URLSearchParams(window.location.search).has(this.openWithValue)) {
            const open = () => openReconciliationModal(this.element.closest('form'));
            document.addEventListener('turbo:load', open, { once: true });
            this.unbinds.push(() => document.removeEventListener('turbo:load', open));
        }
    }

    disconnect() {
        this.unbinds.forEach((unbind) => unbind());
    }
}
