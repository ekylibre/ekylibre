import { Controller } from '@hotwired/stimulus';
import Sortable from 'sortablejs';
import { onJQueryEvents } from 'lib/jquery_events';

// Beehives (dashboards of cells) of the page, driven by links whose href
// targets the beehive (data-beehive-task, data-beehive-remove), including the
// links of the heading toolbar: configuration with sortable cells, fullscreen,
// new boxes and cells, reset (former backend/beehive.js)
export default class extends Controller {
    connect() {
        const $ = window.jQuery;
        const task = (name, action) => onJQueryEvents(this.element, 'click', (event) => {
            const link = $(event.currentTarget);
            action($(link.attr('href')), link);
            return false;
        }, `a[href][data-beehive-task='${name}']`);
        this.unbinds = [
            task('configure', (beehive, link) => this.configure(beehive, link)),
            task('fullscreen', (beehive) => this.fullscreen(beehive[0])),
            task('new-box', (beehive) => this.addBox(beehive)),
            task('new-cell', (beehive) => this.addCell(beehive)),
            task('reset', (beehive) => this.reset(beehive)),
            onJQueryEvents(this.element, 'click', (event) => {
                const link = $(event.currentTarget);
                link.closest('*[data-beehive-cell]').remove();
                $(window).trigger('resize');
                this.save($(link.attr('href')));
                return false;
            }, "*[data-beehive-cell] a[href][data-beehive-remove='cell']"),
        ];
        // Titles of the cells in error are marked
        $(this.element).find('.beehive .cell').each((_index, cell) => {
            if ($(cell).find('.cell-content .error').length > 0) {
                $(cell).closest('.beehive').find(`.cell-title[href="#${cell.id}"]`).closest('li').addClass('error');
            }
        });
    }

    disconnect() {
        this.unbinds.forEach((unbind) => unbind());
    }

    configure(beehive, link) {
        if (beehive.hasClass('configuring')) {
            beehive.removeClass('configuring');
            this.unsetSortable(beehive);
            link.removeClass('active');
            window.jQuery(window).trigger('resize');
        } else {
            beehive.addClass('configuring');
            link.addClass('active');
            this.setSortable(beehive);
        }
    }

    fullscreen(beehive) {
        const request = beehive.requestFullscreen || beehive.requestFullScreen || beehive.msRequestFullscreen || beehive.mozRequestFullScreen || beehive.webkitRequestFullscreen;
        if (request) {
            request.call(beehive);
        } else {
            console.warn('Cannot request fullscreen');
        }
    }

    save(beehive) {
        const $ = window.jQuery;
        const boxes = beehive.find('*[data-beehive-box]').map((_index, box) => ({
            cells: $(box).find('*[data-beehive-cell]').map((_i, cell) => $(cell).data('beehive-cell')).get(),
        })).get();
        $.ajax({
            url: beehive.data('beehive-save-url'),
            type: 'patch',
            data: { boxes },
            error(request, status, error) {
                console.error(`Cannot save beehive: ${status} ${error}`, request);
            },
        });
    }

    reset(beehive) {
        window.jQuery.ajax({
            url: beehive.data('beehive-reset-url'),
            type: 'post',
            success: () => window.Turbo.visit(window.location.href),
        });
    }

    // Cells are moved by their title between the boxes (SortableJS)
    setSortable(beehive) {
        this.addBoxIfNone(beehive);
        this.unsetSortable(beehive);
        beehive[0].beehiveSortables = beehive.find('*[data-beehive-box]').toArray().map((box) => Sortable.create(box, {
            group: `beehive-${beehive.attr('id')}`,
            handle: '.cell-title',
            draggable: '[data-beehive-cell]',
            ghostClass: 'cell-placeholder',
            onEnd: (event) => {
                if (event.from === event.to && event.oldIndex === event.newIndex) return;
                window.jQuery(window).trigger('resize');
                this.save(beehive);
            },
        }));
    }

    unsetSortable(beehive) {
        (beehive[0].beehiveSortables || []).forEach((sortable) => sortable.destroy());
        beehive[0].beehiveSortables = [];
    }

    addBox(beehive) {
        window.jQuery('<div>').addClass('box box-horizontal').attr('data-beehive-box', 'horizontal').insertBefore(beehive.find("*[data-beehive-task='new-box']"));
        this.setSortable(beehive);
    }

    addBoxIfNone(beehive) {
        if (beehive.find('*[data-beehive-box]').length <= 0) this.addBox(beehive);
    }

    addCell(beehive) {
        const $ = window.jQuery;
        const name = beehive.find("select[name='cell']").val();
        this.addBoxIfNone(beehive);
        const box = beehive.find('*[data-beehive-box]').first();
        $.ajax({
            url: `/backend/cells/${name}_cell`,
            data: { beehive: beehive.data('beehive'), type: name, layout: true },
            dataType: 'html',
            success: (data) => {
                const cell = $(data);
                cell.appendTo(box);
                cell.trigger('cell:load');
                $(window).trigger('resize');
                this.save(beehive);
            },
            error(request, _status, error) {
                console.error(`Error while retrieving full cell ${name}: ${error}`, request);
                beehive.trigger('cell:error');
            },
        });
    }
}
