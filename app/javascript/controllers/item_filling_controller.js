import { Controller } from '@hotwired/stimulus';
import { widgetInstance } from 'lib/widget';
import { onDocumentEvents } from 'lib/document_events';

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
        const $ = window.jQuery;
        this.unbind = onDocumentEvents([
            ['focusout', 'input[data-add-item-unless]', (event) => this.addItem($(event.currentTarget))],
            ['keyup', 'input[data-exclusive-nullify]', (event) => {
                const input = $(event.currentTarget);
                const scope = input.data('use-closest') ? input.closest(input.data('use-closest')) : $('html');
                if (input.numericalValue() !== 0) scope.find(input.data('exclusive-nullify')).val('');
            }],
        ]);
    }

    disconnect() {
        this.unbind();
    }

    addItem(input) {
        const $ = window.jQuery;
        if (input.numericalValue() === 0 || $(input.data('add-item-unless')).hasClass('valid')) return;
        if (input.data('toggled-by') !== undefined && !$(input.data('toggled-by')).is(':checked')) return;
        $(document).one('cocoon:after-insert', (_event, newRow) => {
            input.data('fill-item-with').split(',').map((pair) => pair.split('=>')).forEach(([toField, from]) => {
                const [scope, fromSelector] = from.split('@');
                const fromField = $(input.closest(scope)).find(fromSelector);
                if ($(toField).parent().hasClass('selector') && fromField.val() !== null) {
                    widgetInstance($(newRow).find(toField), 'selector').value(fromField.val());
                } else {
                    const fromValue = fromField.val().length < 1 || Number.isNaN(Number(fromField.val())) ? fromField.val() : fromField.numericalValue();
                    $(newRow).find(toField).val(fromValue);
                }
            });
        });
        $('a[data-association-insertion-node]').click();
    }
}
