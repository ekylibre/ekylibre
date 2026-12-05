// Dialogs loading a page with AJAX in a modal (components/modal), former
// form/dialog.js. Their forms (data-dialog, the id of the dialog) are
// submitted with AJAX too: the X-Return-Code header of the response selects
// the function of settings.returns called with (frame, data, status,
// request), frame being the dialog content element (closeDialog(frame)
// closes it, setDialogContent(frame, html) replaces its content) and
// request { status, responseText, getResponseHeader() }.
// settings.defaultReturn handles the other codes and settings.error(frame,
// response) the failed submissions (by default, an alert closing the dialog).
import { Modal } from 'components/modal';
import { ajaxErrorHandler } from 'lib/forms';
import { dispatch, isVisible, serializeForm } from 'lib/dom';
import http from 'lib/http';

let count = 0;
const settingsOf = new WeakMap();
const elementOf = (frame) => (typeof frame === 'string' ? document.getElementById(frame) : frame);

// Closes the dialog of the frame (or of the frame id)
export function closeDialog(frame) {
    const element = elementOf(frame);
    if (element && element.dialogModal) element.dialogModal.close();
}

// Settings of the dialog of the frame (or of the frame id)
export function dialogSettings(frame) {
    const element = elementOf(frame);
    return element ? settingsOf.get(element) : undefined;
}

// Title of the dialog: the given one or the first h1 of its content; its
// forms are submitted in the dialog
function initialize(frame, modal) {
    let { title } = settingsOf.get(frame);
    if (title == null) {
        const heading = frame.querySelector('h1');
        if (heading) {
            title = heading.textContent;
            heading.remove();
        }
    }
    if (modal) modal.setTitle(title || '');
    frame.querySelectorAll('form').forEach((form) => form.setAttribute('data-dialog', frame.id));
}

export function setDialogContent(frame, html) {
    const element = elementOf(frame);
    element.dialogModal.setBody(html);
    initialize(element, null);
}

const requestOf = (error) => {
    const response = error.response || { status: 0, data: '', headers: {} };
    return { status: response.status, responseText: typeof response.data === 'string' ? response.data : JSON.stringify(response.data), getResponseHeader: (name) => response.headers[name.toLowerCase()] };
};

// Opens the page of the URL in a dialog (settings.inherit reuses the dialog
// of this id)
export function openDialog(url, options = {}) {
    const frameId = options.inherit != null ? options.inherit : `dialog-${count}`;
    const settings = { header: 'X-Return-Code', ...options };
    const params = { ...(settings.data || {}), dialog: frameId };
    http.get(url, { params, headers: { Accept: 'text/html, */*; q=0.01' } }).then(({ data: content }) => {
        let frame = document.getElementById(frameId);
        let modal = frame ? frame.dialogModal : null;
        if (modal) {
            modal.setBody(content);
        } else {
            modal = new Modal('', content, { size: 'lg' });
            modal.open();
            frame = modal.getBodyElement();
            frame.id = frameId;
            frame.classList.add('dialog', 'ajax-dialog');
            frame.dialogModal = modal;
            // The fields grow while a selector menu is opened
            frame.addEventListener('selector:menu-opened', () => {
                const fields = [...frame.querySelectorAll('.form-fields')].find(isVisible);
                if (!fields) return;
                const style = getComputedStyle(fields);
                const padding = parseInt(style.paddingTop, 10) + parseInt(style.paddingBottom, 10);
                if (fields.scrollHeight > fields.clientHeight) fields.style.height = `${fields.scrollHeight - padding}px`;
            });
            frame.addEventListener('selector:menu-closed', () => {
                const fields = [...frame.querySelectorAll('.form-fields')].find(isVisible);
                if (fields) fields.style.height = 'auto';
            });
        }
        settingsOf.set(frame, settings);
        initialize(frame, modal);
        // Cancel links close the dialog (settings.closeOnCancel)
        if (settings.closeOnCancel && !frame.cancelBound) {
            frame.cancelBound = true;
            frame.addEventListener('click', (event) => {
                if (!event.target.closest('.form-actions a.btn')) return;
                event.preventDefault();
                closeDialog(frame);
            });
        }
        dispatch(frame, 'dialog:show');
    }).catch((error) => {
        ajaxErrorHandler(requestOf(error), 'error', error.message);
        closeDialog(frameId);
    });
    count += 1;
}

// Submits the form of a dialog with AJAX
export function submitDialogForm(target) {
    const form = elementOf(target);
    const frameId = form.getAttribute('data-dialog');
    const frame = document.getElementById(frameId);
    const settings = settingsOf.get(frame) || { header: 'X-Return-Code' };
    const method = (form.getAttribute('method') || 'POST').toUpperCase();
    // HTML expected (an XHR Accept listing JSON first would be served JSON)
    const headers = { Accept: 'text/html, */*; q=0.01' };
    let request;
    if (method === 'GET') {
        // Query string without the files
        const params = serializeForm(form);
        params.set('dialog', frameId);
        request = http.request({ method, url: `${form.action}${form.action.includes('?') ? '&' : '?'}${params}`, headers });
    } else {
        // Multipart body: file fields are sent too
        const body = new FormData(form);
        body.set('dialog', frameId);
        request = http.request({ method, url: form.action, data: body, headers });
    }
    request.then((response) => {
        const xhr = { status: response.status, headers: response.headers, responseText: typeof response.data === 'string' ? response.data : JSON.stringify(response.data), getResponseHeader: (name) => response.headers[name.toLowerCase()] };
        const returnCode = xhr.getResponseHeader(settings.header);
        const returns = settings.returns || {};
        if (Object.hasOwn(returns, returnCode) && typeof returns[returnCode] === 'function') {
            returns[returnCode].call(form, frame, response.data, 'success', xhr);
        } else if (typeof settings.defaultReturn === 'function') {
            settings.defaultReturn.call(form, frame, response.data, 'success', xhr);
        } else {
            const message = `FAILURE (Unknown return code for header ${settings.header}): ${returnCode}`;
            console.error(message);
            // eslint-disable-next-line no-alert
            alert(message);
        }
    }).catch((error) => {
        if (typeof settings.error === 'function') {
            settings.error.call(form, frame, error.response);
        } else {
            ajaxErrorHandler(requestOf(error), 'error', error.message);
            closeDialog(frameId);
        }
    });
    return false;
}
