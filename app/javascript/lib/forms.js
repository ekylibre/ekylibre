// Helpers of the legacy forms (former ekylibre.js and form/scope.js)

// Logs failed legacy AJAX requests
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

// The validate button of the container is disabled while one of its visible
// data-required fields is empty (refreshed on their change when bindFields)
export function toggleValidateButton(container, bindFields = true) {
    const $ = window.jQuery;
    const requiredFields = container.find('[data-required]');
    const validateItemButton = container.find('button[data-validate]');
    const toggleState = () => {
        const empty = requiredFields.not(':hidden').filter((_index, field) => $(field).val() === '').length;
        validateItemButton.attr('disabled', !!empty);
    };
    toggleState();
    if (bindFields) {
        requiredFields.each((_index, field) => $(field).on('selector:change change', toggleState));
        container.bind('visibility:change', toggleState);
    }
}

// Unit name of the last visible storing of the container, from the first one
export function setStorageUnitName(container) {
    container.find('.storing-fields:visible').last().find('.storage-unit-name').html(container.find('.storing-fields').first().find('.storage-unit-name').first().text());
}

// Elements matching the selection in the form of the element (or its
// data-closest or data-scoper ancestor), in the document without one
export function formScopedSelect(element, selection) {
    const $ = window.jQuery;
    const reference = $(element);
    const scope = reference.closest(reference.data('closest') || reference.data('scoper') || 'form');
    return scope.length > 0 ? scope.find(selection) : $(selection);
}
