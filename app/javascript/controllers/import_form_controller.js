import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

// Import forms of the new import page: choosing a nature shows the file
// upload part, the cancel button hides it again and resets the nature, the
// page scroll being kept (former backend/imports.js)
export default class extends Controller {
    connect() {
        const $ = window.jQuery;
        const form = $(this.element);
        const keepScroll = (callback) => {
            const position = $('#core').scrollTop();
            callback();
            $('#core').scrollTop(position);
        };
        const unbindNature = onJQueryEvents(this.element, 'change', function () {
            keepScroll(() => form.find('.import-file-upload').toggle(!!$(this).val()));
        }, 'select#import_nature');
        const unbindCancel = onJQueryEvents(this.element, 'click', function (event) {
            event.preventDefault();
            keepScroll(() => form.find($(this).data('hide-content')).hide());
            form.find('select#import_nature').prop('selectedIndex', 0);
        }, 'button.btn[data-hide-content]');
        this.unbind = () => { unbindNature(); unbindCancel(); };
    }

    disconnect() {
        this.unbind();
    }
}
