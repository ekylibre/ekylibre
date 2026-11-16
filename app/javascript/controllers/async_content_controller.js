import { Controller } from '@hotwired/stimulus';

// Content loaded asynchronously from its data-async-content URL, mainly
// dashboard cells (former backend/async_contents.js). The response is inserted with jQuery so that its
// scripts run, and the cell:load/cell:empty/cell:error events are triggered
// for the charts and maps listening to them.
export default class extends Controller {
    connect() {
        if (this.loaded) return;
        this.loaded = true;
        const $ = window.jQuery;
        const element = $(this.element);
        let container = element.closest('*[data-beehive-cell]');
        if (!container.length) container = element;
        container.addClass('loading');
        element.html("<i class='cell-indicator'></i>");
        $.ajax({
            url: this.element.dataset.asyncContent,
            dataType: 'html',
            success: (data) => {
                container.removeClass('loading');
                if (!data || $.trim(data) === '') {
                    container.addClass('blank');
                    element.append($(`<p class='cell-message'>${this.element.dataset.asyncContentEmptyMessage}</p>`));
                    element.trigger('cell:empty');
                } else {
                    element.html(data);
                    element.trigger('cell:load');
                    $(window).trigger('resize');
                }
            },
            error: (request, status, error) => {
                console.error(`Error while retrieving ${this.element.dataset.asyncContent} cell content: ${status} ${error}`);
                container.removeClass('loading');
                container.addClass('errored');
                element.append($(`<p class='cell-message'>${this.element.dataset.asyncContentErrorMessage}</p>`));
                element.trigger('cell:error');
            },
        });
    }
}
