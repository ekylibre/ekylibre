// Dialog of the plugins (ekylibre.Dialog.open(url, { success, invalid,
// error })), an ajax dialog of lib/dialog: its forms are submitted in the
// dialog, which is closed on success (X-Return-Code) and shows the response
// otherwise, and cancel links close it; the callbacks get the response
// { data, status, headers } (headers in lower case).
import { closeDialog, openDialog as openAjaxDialog, setDialogContent } from 'lib/dialog';

const responseOf = (data, request) => ({ data, status: request.status, headers: request.headers });

function openDialog(url, options = {}) {
    const show = (frame, data) => setDialogContent(frame, data);
    openAjaxDialog(url, {
        title: options.title,
        closeOnCancel: true,
        returns: {
            success(frame, data, _status, request) {
                if (options.success) options.success(responseOf(data, request));
                closeDialog(frame);
            },
            invalid(frame, data, _status, request) {
                if (options.invalid) options.invalid(responseOf(data, request));
                show(frame, data);
            },
        },
        defaultReturn: show,
        error(_frame, response) {
            if (options.error) options.error(response);
        },
    });
    return this;
}

export { openDialog };
