// Dialogs loading a page with AJAX in a modal (components/modal), former
// form/dialog.js. Their forms (data-dialog, the id of the dialog) are
// submitted with AJAX too: the X-Return-Code header of the response selects
// the function of settings.returns called with (frame, data, status,
// request), frame being the dialog content (closeDialog(frame) closes it).
import { Modal } from 'components/modal';
import { ajaxErrorHandler } from 'lib/forms';

const $ = (...args) => window.jQuery(...args);
let count = 0;

// Closes the dialog of the frame (or of the frame id)
export function closeDialog(frame) {
    const element = typeof frame === 'string' ? document.getElementById(frame) : $(frame)[0];
    if (element && element.dialogModal) element.dialogModal.close();
}

// Title of the dialog: the given one or the first h1 of its content
function initialize(frame, modal) {
    const frameId = frame.attr('id');
    let { title } = frame.prop('dialogSettings');
    if (title == null) {
        const heading = frame.find('h1').first();
        if (heading[0] != null) {
            title = heading.text();
            heading.remove();
        }
    }
    modal.setTitle(title || '');
    frame.find('form').each((_index, form) => $(form).attr('data-dialog', frameId));
}

// Opens the page of the URL in a dialog (settings.inherit reuses the dialog
// of this id)
export function openDialog(url, options = {}) {
    const frameId = options.inherit != null ? options.inherit : `dialog-${count}`;
    const settings = { header: 'X-Return-Code', ...options };
    const data = { ...(settings.data || {}), dialog: frameId };
    window.jQuery.ajax(url, {
        data,
        success(content) {
            let frame = $(`#${frameId}`);
            let modal = frame.length ? frame[0].dialogModal : null;
            if (modal) {
                modal.setBody(content);
            } else {
                modal = new Modal('', content, { size: 'lg' });
                modal.open();
                frame = $(modal.getBodyElement()).attr('id', frameId).addClass('dialog ajax-dialog');
                frame[0].dialogModal = modal;
                // The fields grow while a selector menu is opened
                frame.on('selector:menu-opened', () => {
                    const fields = frame.find('.form-fields:visible');
                    if (!fields.length) return;
                    const padding = parseInt(fields.css('padding-top'), 10) + parseInt(fields.css('padding-bottom'), 10);
                    if (fields[0].scrollHeight > fields.height() + padding) fields.height(fields[0].scrollHeight - padding);
                });
                frame.on('selector:menu-closed', () => frame.find('.form-fields:visible').height('auto'));
            }
            frame.prop('dialogSettings', settings);
            initialize(frame, modal);
            frame.trigger('dialog:show');
        },
        error(request, status, error) {
            ajaxErrorHandler(request, status, error);
            closeDialog(frameId);
        },
    });
    count += 1;
}

// Submits the form of a dialog with AJAX
export function submitDialogForm(form) {
    const frameId = form.attr('data-dialog');
    const settings = $(`#${frameId}`).prop('dialogSettings');
    form.append($(document.createElement('input')).attr({ type: 'hidden', name: 'dialog', value: frameId }));
    window.jQuery.ajax(form.attr('action'), {
        type: form.attr('method') || 'POST',
        data: form.serialize(),
        success(data, status, request) {
            const frame = $(`#${frameId}`);
            const returnCode = request.getResponseHeader(settings.header);
            const returns = settings.returns || {};
            if (Object.hasOwn(returns, returnCode) && typeof returns[returnCode] === 'function') {
                returns[returnCode].call(form, frame, data, status, request);
            } else if (typeof settings.defaultReturn === 'function') {
                settings.defaultReturn.call(form, frame, data, status, request);
            } else {
                const message = `FAILURE (Unknown return code for header ${settings.header}): ${returnCode}`;
                console.error(message);
                // eslint-disable-next-line no-alert
                alert(message);
            }
        },
        error(request, status, error) {
            ajaxErrorHandler(request, status, error);
            closeDialog(frameId);
        },
    });
    return false;
}
