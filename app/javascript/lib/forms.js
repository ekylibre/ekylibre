// Helpers of the legacy forms (former ekylibre.js and form/scope.js)
import { elements, isVisible } from 'lib/dom';

// Logs failed AJAX requests
export function ajaxErrorHandler(_request, status, error) {
    console.error(`AJAX failure (${status}): ${error}`);
    return true;
}

// Prevents the default action of the event and stops its propagation
export function stopEvent(event) {
    if (!event || event.stopped !== undefined) return;
    event.stopPropagation();
    event.stopImmediatePropagation();
    event.preventDefault();
}

const first = (target) => elements(target)[0];

// The validate button of the container is disabled while one of its visible
// data-required fields is empty (refreshed on their change when bindFields)
export function toggleValidateButton(target, bindFields = true) {
    const container = first(target);
    if (!container) return;
    const requiredFields = [...container.querySelectorAll('[data-required]')];
    const buttons = container.querySelectorAll('button[data-validate]');
    const toggleState = () => {
        const empty = requiredFields.filter((field) => isVisible(field) && field.value === '').length;
        buttons.forEach((button) => { button.disabled = !!empty; });
    };
    toggleState();
    if (bindFields) {
        requiredFields.forEach((field) => ['selector:change', 'change'].forEach((name) => field.addEventListener(name, toggleState)));
        container.addEventListener('visibility:change', toggleState);
    }
}

// Unit name of the last visible storing of the container, from the first one
export function setStorageUnitName(target) {
    const container = first(target);
    if (!container) return;
    const storings = [...container.querySelectorAll('.storing-fields')];
    const visible = storings.filter(isVisible);
    const source = storings[0] && storings[0].querySelector('.storage-unit-name');
    const last = visible[visible.length - 1];
    if (last && source) last.querySelectorAll('.storage-unit-name').forEach((name) => { name.innerHTML = source.textContent; });
}

// Elements matching the selection in the form of the element (or its
// data-closest or data-scoper ancestor), in the document without one
export function formScopedSelect(target, selection) {
    const element = first(target);
    if (!selection) return [];
    const scope = element ? element.closest(element.dataset.closest || element.dataset.scoper || 'form') : null;
    return [...(scope || document).querySelectorAll(selection)];
}
