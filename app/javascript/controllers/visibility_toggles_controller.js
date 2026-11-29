import { Controller } from '@hotwired/stimulus';
import { closeDialog } from 'lib/dialog';
import { dispatch, hide, isVisible, on, query, show, slideToggle, toggle } from 'lib/dom';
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
const all = (selector) => {
    try {
        return selector ? [...document.querySelectorAll(selector)] : [];
    } catch (_error) {
        return [];
    }
};

function slideToggleTargets(radio) {
    const parent = radio.closest(radio.dataset.parent);
    const targets = parent ? query(radio.dataset.slideToggle, parent) : [];
    const closest = radio.dataset.slideToggleClosest;
    return closest ? [...new Set(targets.map((target) => target.closest(closest)).filter(Boolean))] : targets;
}

function showValueElements(select) {
    const prefix = select.dataset.showValue;
    [...select.options].forEach((option) => hide(all(prefix + option.value)));
    show(all(prefix + select.value));
}

// Handlers returning true let the event go on
const handled = (handler) => (event, element) => {
    if (handler(event, element) === true) return;
    event.preventDefault();
    event.stopPropagation();
};

export default class extends Controller {
    connect() {
        const bindings = [
            ['change keypress', 'select[data-show-value]', (_event, select) => showValueElements(select)],
            ['click', 'a[data-toggle-with]', handled((_event, link) => {
                const scope = link.dataset.useClosest ? link.closest(link.dataset.useClosest) : document.documentElement;
                const visible = isVisible(link);
                toggle(link, !visible);
                if (scope) toggle(query(link.dataset.toggleWith, scope), visible);
            })],
            ['click', 'a[data-toggle-visibility]', handled((_event, link) => {
                all(link.dataset.toggleVisibility).forEach((target) => toggle(target, !isVisible(target)));
            })],
            ['change', "input[type='radio'][data-slide-toggle]", (_event, input) => {
                slideToggle(slideToggleTargets(input));
                const parent = input.closest(input.dataset.parent);
                if (!parent) return;
                parent.querySelectorAll(`input[type='radio'][name='${input.getAttribute('name')}'][data-slide-toggle]`).forEach((radio) => {
                    if (radio !== input) dispatch(radio, 'uncheck');
                });
            }],
            ['uncheck', "input[type='radio'][data-slide-toggle]", (_event, input) => hide(slideToggleTargets(input))],
            ['click', 'a[data-target]', handled((_event, link) => all(link.dataset.target).forEach((target) => target.classList.toggle('visible')))],
            ['click', 'a[data-remove]', handled((_event, link) => all(link.dataset.remove).forEach((target) => target.remove()))],
            ['click', 'a[data-remove-closest]', handled((_event, link) => {
                const target = link.closest(link.dataset.removeClosest);
                if (target) target.remove();
            })],
            ['click', '*[data-close-dialog]', handled((_event, element) => closeDialog(String(element.dataset.closeDialog)))],
            ['click', '*[data-click]', handled((_event, element) => all(element.dataset.click).forEach((target) => target.click()))],
            ['change', "input[type='checkbox'][data-add-class-to]", (_event, input) => {
                const classes = (input.dataset.addClass || input.getAttribute('class') || '').split(/\s+/).filter(Boolean);
                all(input.dataset.addClassTo).forEach((target) => classes.forEach((name) => target.classList.toggle(name, input.checked)));
            }],
        ];
        this.unbinds = bindings.map(([events, selector, handler]) => on(document, events, selector, handler));
        this.cancelSetUp = onPageLoad(() => document.querySelectorAll('select[data-show-value]').forEach((select) => showValueElements(select)));
    }

    disconnect() {
        this.unbinds.forEach((unbind) => unbind());
        this.cancelSetUp();
    }
}
