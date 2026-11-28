import { Controller } from '@hotwired/stimulus';
import { ajaxErrorHandler } from 'lib/forms';
import { onJQueryEvents } from 'lib/jquery_events';
import { checkAccesses } from 'controllers/access_controller';

// Role selector of the user form: choosing a role replaces the access rights
// by the role ones (data-refresh-access-control-list URL) (former accesses.js)
export default class extends Controller {
    connect() {
        // selector:change is triggered with jQuery by the selector widget
        this.unbind = onJQueryEvents(this.element, 'selector:change', (event, selected, wasInitializing) => {
            if (!wasInitializing) this.refresh();
        });
    }

    disconnect() {
        this.unbind();
    }

    refresh() {
        const $ = window.jQuery;
        const element = $(this.element);
        $.ajax(element.data('refresh-access-control-list').replace(/ID/g, element.selector('value')), {
            dataType: 'json',
            success(data) {
                $('*[data-access]').removeClass('active');
                Object.entries(data.rights).forEach(([resource, actions]) => {
                    actions.forEach((action) => $(`*[data-access='${action}-${resource}']`).addClass('active'));
                });
                checkAccesses($('*[data-access]'));
            },
            error: ajaxErrorHandler,
        });
    }
}
