import { Controller } from '@hotwired/stimulus';
import { Turbo } from '@hotwired/turbo-rails';
import Sortable from 'sortablejs';
import { dispatch, on, parseElements } from 'lib/dom';
import http from 'lib/http';

// Beehives (dashboards of cells) of the page, driven by links whose href
// targets the beehive (data-beehive-task, data-beehive-remove), including the
// links of the heading toolbar: configuration with sortable cells, fullscreen,
// new boxes and cells, reset (former backend/beehive.js)
export default class extends Controller {
    connect() {
        const task = (name, action) => on(document, 'click', `a[href][data-beehive-task='${name}']`, (event, link) => {
            event.preventDefault();
            event.stopPropagation();
            const beehive = document.querySelector(link.getAttribute('href'));
            if (beehive) action(beehive, link);
        });
        this.unbinds = [
            task('configure', (beehive, link) => this.configure(beehive, link)),
            task('fullscreen', (beehive) => this.fullscreen(beehive)),
            task('new-box', (beehive) => this.addBox(beehive)),
            task('new-cell', (beehive) => this.addCell(beehive)),
            task('reset', (beehive) => this.reset(beehive)),
            on(document, 'click', "*[data-beehive-cell] a[href][data-beehive-remove='cell']", (event, link) => {
                event.preventDefault();
                event.stopPropagation();
                link.closest('*[data-beehive-cell]').remove();
                dispatch(window, 'resize');
                const beehive = document.querySelector(link.getAttribute('href'));
                if (beehive) this.save(beehive);
            }),
        ];
        // Titles of the cells in error are marked
        this.element.querySelectorAll('.beehive .cell').forEach((cell) => {
            if (!cell.querySelector('.cell-content .error')) return;
            const title = cell.closest('.beehive').querySelector(`.cell-title[href="#${cell.id}"]`);
            const item = title ? title.closest('li') : null;
            if (item) item.classList.add('error');
        });
    }

    disconnect() {
        this.unbinds.forEach((unbind) => unbind());
    }

    configure(beehive, link) {
        if (beehive.classList.contains('configuring')) {
            beehive.classList.remove('configuring');
            this.unsetSortable(beehive);
            link.classList.remove('active');
            dispatch(window, 'resize');
        } else {
            beehive.classList.add('configuring');
            link.classList.add('active');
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

    // Boxes and their cells, as boxes[<n>][cells][]=<cell>
    save(beehive) {
        const params = new URLSearchParams();
        beehive.querySelectorAll('*[data-beehive-box]').forEach((box, index) => {
            box.querySelectorAll('*[data-beehive-cell]').forEach((cell) => params.append(`boxes[${index}][cells][]`, cell.dataset.beehiveCell));
        });
        http.request({ method: 'patch', url: beehive.dataset.beehiveSaveUrl, data: params })
            .catch((error) => console.error(`Cannot save beehive: ${error.message}`));
    }

    reset(beehive) {
        http.post(beehive.dataset.beehiveResetUrl).then(() => Turbo.visit(window.location.href));
    }

    // Cells are moved by their title between the boxes (SortableJS)
    setSortable(beehive) {
        this.addBoxIfNone(beehive);
        this.unsetSortable(beehive);
        beehive.beehiveSortables = [...beehive.querySelectorAll('*[data-beehive-box]')].map((box) => Sortable.create(box, {
            group: `beehive-${beehive.id}`,
            handle: '.cell-title',
            draggable: '[data-beehive-cell]',
            ghostClass: 'cell-placeholder',
            onEnd: (event) => {
                if (event.from === event.to && event.oldIndex === event.newIndex) return;
                dispatch(window, 'resize');
                this.save(beehive);
            },
        }));
    }

    unsetSortable(beehive) {
        (beehive.beehiveSortables || []).forEach((sortable) => sortable.destroy());
        beehive.beehiveSortables = [];
    }

    addBox(beehive) {
        const box = document.createElement('div');
        box.className = 'box box-horizontal';
        box.setAttribute('data-beehive-box', 'horizontal');
        const newBox = beehive.querySelector("*[data-beehive-task='new-box']");
        if (newBox) newBox.before(box);
        this.setSortable(beehive);
    }

    addBoxIfNone(beehive) {
        if (!beehive.querySelector('*[data-beehive-box]')) this.addBox(beehive);
    }

    addCell(beehive) {
        const select = beehive.querySelector("select[name='cell']");
        const name = select ? select.value : undefined;
        this.addBoxIfNone(beehive);
        const box = beehive.querySelector('*[data-beehive-box]');
        const params = { beehive: beehive.dataset.beehive, type: name, layout: true };
        http.get(`/backend/cells/${name}_cell`, { params, headers: { Accept: 'text/html, */*; q=0.01' } }).then(({ data }) => {
            const cells = parseElements(data);
            box.append(...cells);
            cells.forEach((cell) => dispatch(cell, 'cell:load'));
            dispatch(window, 'resize');
            this.save(beehive);
        }).catch((error) => {
            console.error(`Error while retrieving full cell ${name}: ${error.message}`);
            dispatch(beehive, 'cell:error');
        });
    }
}
