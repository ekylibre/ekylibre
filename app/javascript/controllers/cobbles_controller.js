import { Controller } from '@hotwired/stimulus';

// Cobbles of a show page, reordered by dragging their title; the order is
// saved to the data-cobbles URL (former cobblers.js)
export default class extends Controller {
    connect() {
        const $ = window.jQuery;
        const widget = $(this.element);
        if (widget.hasClass('ui-sortable')) return;
        widget.sortable({
            handle: '.cobble-title',
            tolerance: 'pointer',
            placeholder: 'cobble cobble-placeholder',
            items: '.cobble',
            containment: 'parent',
            update() {
                $(window).trigger('resize');
                const order = widget.find('> .cobbles-body > .cobble').map(function () { return $(this).attr('id'); }).get();
                $.ajax({ url: widget.data('cobbles'), type: 'patch', data: { order } });
            },
        });
    }
}
