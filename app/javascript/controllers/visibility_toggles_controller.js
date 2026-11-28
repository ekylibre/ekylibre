import { Controller } from '@hotwired/stimulus';
import { onDocumentEvents } from 'lib/document_events';
import { onPageLoad } from 'lib/page_load';

// Global controller (on the layout body): elements shown, hidden, removed or
// clicked from links, checkboxes, radios and selects (former ui.js):
// - select[data-show-value]: shows the element <prefix><value> of the value
// - a[data-toggle-with]: swaps the link with the elements (in data-use-closest)
// - a[data-toggle-visibility]: toggles the elements
// - input:radio[data-slide-toggle]: slides the elements of the checked radio
//   (in data-parent, their data-slide-toggle-closest) and hides the others
// - a[data-target]: toggles the visible class of the target
// - a[data-remove], a[data-remove-closest], *[data-close-dialog]: remove
//   elements, the closest one or the dialog
// - *[data-click]: clicks the elements
// - input:checkbox[data-add-class-to]: sets the classes (data-add-class or
//   its own) on the elements while checked
function slideToggleTargets(radio) {
    const $ = window.jQuery;
    const input = $(radio);
    const targets = input.closest(input.data('parent')).find(input.data('slide-toggle'));
    return input.data('slide-toggle-closest') ? targets.closest(input.data('slide-toggle-closest')) : targets;
}

function showValueElements(select) {
    const $ = window.jQuery;
    const prefix = $(select).data('show-value');
    $(select).find('option').each((_index, option) => $(prefix + $(option).val()).hide());
    $(prefix + $(select).val()).show();
}

export default class extends Controller {
    connect() {
        const $ = window.jQuery;
        this.unbind = onDocumentEvents([
            ['change keypress', 'select[data-show-value]', (event) => showValueElements(event.currentTarget)],
            ['click', 'a[data-toggle-with]', (event) => {
                const link = $(event.currentTarget);
                const scope = link.data('use-closest') ? link.closest(link.data('use-closest')) : $('html');
                const visible = link.is(':visible');
                link.toggle(!visible);
                scope.find(link.data('toggle-with')).toggle(visible);
                return false;
            }],
            ['click', 'a[data-toggle-visibility]', (event) => {
                $($(event.currentTarget).data('toggle-visibility')).each((_index, target) => $(target).toggle(!$(target).is(':visible')));
                return false;
            }],
            ['change', 'input:radio[data-slide-toggle]', (event) => {
                const input = $(event.currentTarget);
                slideToggleTargets(input).slideToggle();
                input.closest(input.data('parent')).find(`input:radio[name='${input.attr('name')}'][data-slide-toggle]`).not(input).trigger('uncheck');
            }],
            ['uncheck', 'input:radio[data-slide-toggle]', (event) => slideToggleTargets(event.currentTarget).hide()],
            ['click', 'a[data-target]', (event) => {
                $($(event.currentTarget).data('target')).toggleClass('visible');
                return false;
            }],
            ['click', 'a[data-remove]', (event) => {
                $($(event.currentTarget).data('remove')).deepRemove();
                return false;
            }],
            ['click', 'a[data-remove-closest]', (event) => {
                $(event.currentTarget).closest($(event.currentTarget).data('removeClosest')).remove();
                return false;
            }],
            ['click', '*[data-close-dialog]', (event) => {
                const frame = $(`#${$(event.currentTarget).data('close-dialog')}`);
                frame.dialog('close');
                frame.dialog('destroy');
                frame.remove();
                return false;
            }],
            ['click', '*[data-click]', (event) => {
                $($(event.currentTarget).data('click')).each((_index, element) => $(element).trigger('click'));
                return false;
            }],
            ['change', 'input:checkbox[data-add-class-to]', (event) => {
                const input = $(event.currentTarget);
                $(input.data('add-class-to')).toggleClass(input.data('add-class') || input.attr('class'), input.prop('checked'));
            }],
        ]);
        this.cancelSetUp = onPageLoad(() => $('select[data-show-value]').each((_index, select) => showValueElements(select)));
    }

    disconnect() {
        this.unbind();
        this.cancelSetUp();
    }
}
