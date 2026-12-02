import { Controller } from '@hotwired/stimulus';
import { Turbo } from '@hotwired/turbo-rails';
import { Dropdown } from 'bootstrap';
import { closeDialog, openDialog, setDialogContent } from 'lib/dialog';
import { data, on } from 'lib/dom';
import http, { turboStream } from 'lib/http';
import { onPageLoad } from 'lib/page_load';

// Animals board (golumns): groups (columns) with their places (containers)
// and animals loaded from the server. Checked animals are moved by drag and
// drop on a place or a group, and the actions open in dialogs with the
// checked animals (former backend/animals.js and Knockout golumn models)
const SEX_ICONS = { male: 'icon-mars', female: 'icon-venus' };

function element(tag, className, attributes = {}) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    Object.entries(attributes).forEach(([name, value]) => node.setAttribute(name, value));
    return node;
}

function textElement(tag, className, text) {
    const node = element(tag, className);
    node.textContent = text;
    return node;
}

export default class extends Controller {
    connect() {
        this.selection = new Map();
        this.keeperId = undefined;
        this.unbinds = [
            on(document, 'click', 'a[data-toggle=dialog]', (event, link) => this.openAction(event, link)),
            on(document, 'click', '[data-scoped-items]', (event, scope) => {
                document.querySelectorAll('[data-toggle=item-scope]').forEach((item) => item.classList.remove('active'));
                scope.classList.add('active');
                this.load();
                event.preventDefault();
            }),
            onPageLoad(() => {
                this.load();
                const columns = document.querySelector('.golumn-columns');
                if (!columns) return;
                this.scrolled = () => document.querySelectorAll('.golumn-items-counter').forEach((counter) => { counter.style.right = `${-columns.scrollLeft}px`; });
                columns.addEventListener('scroll', this.scrolled);
                this.unbinds.push(() => columns.removeEventListener('scroll', this.scrolled));
            }),
        ];
    }

    disconnect() {
        this.unbinds.forEach((unbind) => unbind());
    }

    get columns() {
        return this.element.querySelector('.golumn-columns-container');
    }

    load() {
        this.selection.clear();
        this.updateCounter();
        const scope = data(document.querySelector('[data-scoped-items].active'), 'scopedItems');
        this.element.classList.add('loading');
        http.get('/backend/animals/load_animals', { params: { golumn_id: this.element.dataset.golumns, scope } })
            .then(({ data: animals }) => this.render(animals))
            .finally(() => this.element.classList.remove('loading'));
    }

    // Groups with their places, then the animals without group
    render(data) {
        const groups = data.groups.map((group) => ({ ...group, containers: [...group.places, ...(group.without_place ? [group.without_place] : [])] }));
        if (data.without_group && data.without_group.without_place) groups.push({ ...data.without_group, containers: [data.without_group.without_place] });
        this.columns.replaceChildren(...groups.map((group) => this.renderGroup(group)));
    }

    renderGroup(group) {
        const column = element('div', 'golumn-column');
        column.golumnGroup = group;
        const header = element('div', 'golumn-column-header');
        const handle = element('div', 'golumn-column-handle');
        const edit = element('a', 'edit', { 'data-toggle': 'dialog', 'data-refresh': 'true' });
        if (group.edit_path) edit.setAttribute('href', group.edit_path);
        const count = group.containers.reduce((sum, container) => sum + container.animals.length, 0);
        handle.append(textElement('span', 'golumn-column-title', group.name), edit, textElement('span', 'badge golumn-column-badge', count));
        header.append(handle);
        const body = element('div', 'golumn-column-body');
        const addContainer = element('div', 'add-container dropzone');
        addContainer.innerHTML = '<button class="btn btn-link" type="button"><i class="icon icon-plus text-muted"></i></button>';
        addContainer.style.display = 'none';
        this.dropZone(addContainer, () => this.moveAnimals(undefined, group));
        const list = element('ul', 'golumn-groups');
        list.append(...group.containers.map((container) => this.renderContainer(container, group)));
        body.append(addContainer, list);
        column.append(header, body);
        this.checkAll(header, column);
        return column;
    }

    renderContainer(container, group) {
        const item = element('li', 'golumn-group');
        const header = element('div', 'golumn-group-header');
        const actions = element('div', 'golumn-group-actions');
        const collapser = element('div', 'collapser active');
        actions.append(collapser);
        header.append(actions, textElement('span', 'golumn-group-title', container.name), textElement('span', 'badge golumn-group-badge', container.animals.length));
        const body = element('div', 'golumn-group-body');
        const animals = element('div');
        animals.append(...container.animals.map((animal) => this.renderAnimal(animal)));
        body.append(animals);
        item.append(header, body);
        collapser.addEventListener('click', (event) => {
            event.stopPropagation();
            const hidden = body.classList.toggle('hide');
            collapser.classList.toggle('active', !hidden);
        });
        this.checkAll(header, item);
        this.dropZone(item, () => this.moveAnimals(container, group), () => !item.golumnProtected);
        return item;
    }

    renderAnimal(animal) {
        const item = element('div', `golumn-item status-${animal.status}`);
        item.golumnAnimal = animal;
        const actions = element('div', 'golumn-item-actions');
        const details = element('a', 'details', { 'data-toggle': 'dialog' });
        if (animal.show_path) details.setAttribute('href', animal.show_path);
        actions.append(details);
        item.append(actions, element('i', `sex icon ${SEX_ICONS[animal.sex] || ''}`), textElement('span', 'golumn-item-title', animal.name));
        item.addEventListener('click', (event) => {
            if (event.target.closest('a')) return;
            this.check(item, !item.classList.contains('active'));
        });
        item.addEventListener('dragstart', (event) => this.dragStart(event));
        item.addEventListener('dragend', () => this.enableDropZones(false));
        return item;
    }

    // The header (un)checks all the animals of its column or place
    checkAll(header, scope) {
        header.addEventListener('click', (event) => {
            if (event.target.closest('a, .collapser')) return;
            const checked = header.classList.toggle('active');
            scope.querySelectorAll('.golumn-item').forEach((item) => this.check(item, checked));
            scope.querySelectorAll('.golumn-group-header').forEach((groupHeader) => groupHeader.classList.toggle('active', checked));
        });
    }

    check(item, checked) {
        item.classList.toggle('active', checked);
        item.setAttribute('draggable', checked ? 'true' : 'false');
        // A place with the last checked animal is not a drop zone
        const place = item.closest('.golumn-group');
        if (place) place.golumnProtected = checked;
        if (checked) {
            this.selection.set(item.golumnAnimal.id, item.golumnAnimal);
        } else {
            this.selection.delete(item.golumnAnimal.id);
        }
        this.impactOnSelection();
    }

    updateCounter() {
        const counter = this.element.querySelector('.golumn-items-counter');
        if (!counter) return;
        counter.textContent = this.selection.size;
        counter.style.display = this.selection.size ? '' : 'none';
    }

    // Selected animals are kept by the server, which lists their interventions
    impactOnSelection() {
        const ids = [...this.selection.keys()].join(',');
        this.updateCounter();
        window.clearTimeout(this.impactTimeout);
        this.impactTimeout = window.setTimeout(() => {
            http.post(this.element.dataset.keepAnimalsPath, new URLSearchParams({ id: ids })).then(({ data: keeper }) => {
                if (keeper && keeper.id) this.keeperId = keeper.id;
            });
            const matching = document.querySelector('*[data-matching-interventions-path]');
            if (matching) turboStream(matching.dataset.matchingInterventionsPath, { params: { id: ids } });
        });
    }

    resetSelection() {
        this.element.querySelectorAll('.golumn-item.active').forEach((item) => {
            item.classList.remove('active');
            item.setAttribute('draggable', 'false');
        });
        this.selection.clear();
        this.updateCounter();
        http.post(this.element.dataset.keepAnimalsPath, new URLSearchParams()).then(({ data: keeper }) => {
            if (keeper && keeper.id != null) this.keeperId = undefined;
        });
    }

    dragStart(event) {
        if (!this.selection.size) return;
        const helper = element('div', 'animate-dragging', { 'data-count': this.selection.size });
        helper.append(textElement('div', 'animate-dragging-text', this.selection.values().next().value.name));
        helper.style.position = 'absolute';
        helper.style.top = '-1000px';
        document.body.append(helper);
        event.dataTransfer.setData('text/plain', [...this.selection.keys()].join(','));
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setDragImage(helper, 65, 10);
        window.setTimeout(() => helper.remove());
        this.enableDropZones(true);
    }

    enableDropZones(state) {
        this.dragging = state;
        this.element.querySelectorAll('.add-container').forEach((zone) => { zone.style.display = state ? '' : 'none'; });
        if (!state) this.element.querySelectorAll('.container-drop-hover').forEach((zone) => zone.classList.remove('container-drop-hover'));
    }

    dropZone(zone, onDrop, accepts = () => true) {
        const active = () => this.dragging && accepts();
        zone.addEventListener('dragover', (event) => {
            if (!active()) return;
            event.preventDefault();
            zone.classList.add('container-drop-hover');
        });
        zone.addEventListener('dragleave', () => zone.classList.remove('container-drop-hover'));
        zone.addEventListener('drop', (event) => {
            if (!active()) return;
            event.preventDefault();
            this.enableDropZones(false);
            onDrop();
        });
    }

    // Opens the move of the selected animals to the place and/or group
    moveAnimals(container, group) {
        const params = { parameters: true };
        if (container !== undefined) params.new_container = container.id;
        if (group !== undefined && [...this.selection.values()].some((animal) => !group.containers.some((place) => place.animals.includes(animal)))) params.new_group = group.id;
        openDialog(this.actionUrl(params), {
            returns: {
                success: (frame) => {
                    Turbo.visit(window.location.href, { action: 'replace' });
                    closeDialog(frame);
                },
                invalid(frame, _data, _status, request) {
                    setDialogContent(frame, request.responseText);
                },
            },
        });
    }

    // URL of the action with the selected animals (moving them by default)
    actionUrl(options) {
        const changing = document.querySelector('a[data-target=animal_group_changing]');
        let url = options.base_url || (changing ? changing.getAttribute('href') : undefined);
        const parameters = { ...options };
        delete parameters.base_url;
        delete parameters.parameters;
        if (!parameters.reference_name) parameters.reference_name = 'animal';
        if (this.selection.size && this.keeperId) parameters.keeper_id = this.keeperId;
        if (options.parameters) url += `&${new URLSearchParams(Object.entries(parameters).filter(([, value]) => value !== undefined))}`;
        return url;
    }

    openAction(event, link) {
        event.preventDefault();
        event.stopPropagation();
        const menu = link.closest('.dropdown-menu');
        const toggle = menu ? [...menu.parentElement.children].find((child) => child !== menu && child.matches('.dropdown-toggle')) : null;
        if (toggle) Dropdown.getOrCreateInstance(toggle).toggle();
        openDialog(this.actionUrl({ base_url: link.getAttribute('href'), parameters: data(link, 'parameters'), reference_name: data(link, 'referenceName') }), {
            returns: {
                success: (frame) => {
                    closeDialog(frame);
                    if (data(link, 'refresh')) this.load();
                },
                invalid(frame, _data, _status, request) {
                    setDialogContent(frame, request.responseText);
                },
            },
        });
        this.resetSelection();
    }
}
