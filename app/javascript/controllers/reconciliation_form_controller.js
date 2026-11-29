import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';
import { disableSelectorInput, markNonCompliant, openReconciliationModal, refreshState } from 'lib/reconciliation';

// Reception or purchase invoice form reconciled with purchase orders or
// receptions: badges, non compliant items, reconciliation modal, opened on
// load when the form is prefilled from a list selection (former
// backend/purchase_process/reconciliation.js)
export default class extends Controller {
    static values = { openWith: String };

    connect() {
        const $ = window.jQuery;
        this.unbinds = [
            onJQueryEvents(this.element, 'change', (event) => {
                $(event.currentTarget).closest('.reception-form').toggleClass('reception-form--late', $(event.currentTarget).is(':checked'));
                refreshState();
            }, '#reception_late_delivery'),
            onJQueryEvents(this.element, 'change', (event) => markNonCompliant($(event.currentTarget).closest('tbody.nested-fields'), $(event.currentTarget)), '.reception-item-non-compliant'),
            // Variants of reconciled items cannot be changed
            onJQueryEvents(this.element, 'cocoon:after-insert', (event, inserted) => {
                let target = $(inserted || event.target);
                if (!target.is('tbody')) target = target.closest('tbody');
                if (target.find('.nested-item-form[data-item-id]').length) disableSelectorInput(target.find('input[id*="variant"]'));
            }),
            onJQueryEvents(this.element, 'cocoon:after-remove', () => refreshState()),
            onJQueryEvents(this.element, 'iceberg:cancelled iceberg:validated', (_event, data) => {
                markNonCompliant(data.line);
                refreshState();
            }),
            onJQueryEvents(this.element, 'click', (event) => openReconciliationModal($(event.target).closest('form')), '#showReconciliationModal'),
            onJQueryEvents(this.element, 'selector:change', () => $('#showReconciliationModal').removeClass('disabled'), '.reception_sender .field-controls .selector, .purchase_invoice_supplier .field-controls .selector'),
        ];
        if (this.openWithValue && new URLSearchParams(window.location.search).has(this.openWithValue)) {
            const open = () => openReconciliationModal($(this.element).closest('form'));
            document.addEventListener('turbo:load', open, { once: true });
            this.unbinds.push(() => document.removeEventListener('turbo:load', open));
        }
    }

    disconnect() {
        this.unbinds.forEach((unbind) => unbind());
    }
}
