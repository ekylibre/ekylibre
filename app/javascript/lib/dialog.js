// Dialogs loading a page with AJAX in a jQuery UI dialog (former
// form/dialog.js). Their forms are submitted with AJAX too: the
// X-Return-Code header of the response selects the function of
// settings.returns called with (frame, data, status, request).
import { ajaxErrorHandler } from 'lib/forms';

const $ = (...args) => window.jQuery(...args);
let count = 0;

function closeFrame(frameId) {
    const frame = $(`#${frameId}`);
    frame.dialog('close');
    frame.remove();
}

// Size of the dialog: auto (0), a ratio of the window (< 1) or in pixels
function dimension(setting, windowSize) {
    if (setting === 0) return 'auto';
    if (setting < 1) return windowSize * setting;
    return setting;
}

// Title of the dialog: the given one or the first h1 of its content
function initialize(frame) {
    const frameId = frame.attr('id');
    let { title } = frame.prop('dialogSettings');
    if (title == null) {
        const heading = $(`#${frameId} h1`);
        if (heading[0] != null) {
            title = heading.text();
            heading.remove();
        }
    }
    frame.dialog('option', 'title', title);
    $(`#${frameId} form`).each((_index, form) => $(form).attr('data-dialog', frameId));
}

// Opens the page of the URL in a dialog (settings.inherit reuses the dialog
// of this id)
export function openDialog(url, options = {}) {
    const frameId = options.inherit != null ? options.inherit : `dialog-${count}`;
    const settings = { header: 'X-Return-Code', width: 0.9, height: 0.9, ...options };
    const data = { ...(settings.data || {}), dialog: frameId };
    window.jQuery.ajax(url, {
        data,
        success(content) {
            let frame = $(`#${frameId}`);
            if (!frame.length) {
                frame = $(document.createElement('div'));
                $('body').append(frame);
            }
            frame.attr({ id: frameId, class: 'dialog ajax-dialog', style: 'display:none;' });
            frame.html(content);
            frame.prop('dialogSettings', settings);
            // Ensure dialog content is visible
            if (frame.is(':ui-dialog')) frame.addClass('ui-dialog-content');
            frame.dialog({
                autoOpen: false,
                show: 'fade',
                modal: true,
                width: dimension(settings.width, $(window).width()),
                maxHeight: dimension(settings.height, $(window).height()),
            });
            frame.css('overflow-y', 'auto');
            initialize(frame);
            frame.dialog('open');
            frame.trigger('dialog:show');
            // The fields grow while a selector menu is opened
            $(`#${frameId}`).on('selector:menu-opened', function grow() {
                const fields = $(this).find('.form-fields:visible');
                const padding = parseInt(fields.css('padding-top').replace('px', ''), 10) + parseInt(fields.css('padding-bottom').replace('px', ''), 10);
                if (fields[0].scrollHeight > fields.height() + padding) fields.height(fields[0].scrollHeight - padding);
            });
            $(`#${frameId}`).on('selector:menu-closed', function shrink() {
                $(this).find('.form-fields:visible').height('auto');
            });
        },
        error(request, status, error) {
            ajaxErrorHandler(request, status, error);
            closeFrame(frameId);
        },
    });
    count += 1;
}

// Submits the form of a dialog with AJAX (this is the form)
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
            closeFrame(frameId);
        },
    });
    return false;
}
