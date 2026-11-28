import { Controller } from '@hotwired/stimulus';
import { openDialog } from 'lib/dialog';
import { onJQueryEvents } from 'lib/jquery_events';
import { onPageLoad } from 'lib/page_load';
import 'lib/golumn/container';
import 'lib/golumn/group';
import 'lib/golumn/knockout_globals';
import 'lib/golumn/knockout_draggable_binding';
import 'lib/golumn/knockout_droppable_binding';
import 'lib/golumn/knockout_functions';
import 'lib/golumn/knockout_helpers';
import 'lib/golumn/knockout_sortable_binding';
import 'lib/golumn/item';

// Animals board (golumns): groups, places and animals loaded in Knockout
// models (window.app, used by the golumn bindings), moved by drag and drop,
// and actions opened in dialogs with the selected animals (former
// backend/animals.js)
class AnimalsBoard {
    constructor(id) {
        const { ko } = window;
        this.id = id;
        this.selectedItemsIndex = {};
        this.groups = ko.observableArray([]);
        this.containers = ko.observableArray([]);
        this.animals = ko.observableArray([]);
        this.counter = ko.observable(0);
        this.keeper_id = undefined;
        this.enableDropZones = this.enableDropZones.bind(this);
        this.moveAnimals = this.moveAnimals.bind(this);
        this.rebuildUrl = this.rebuildUrl.bind(this);
        this.impactOnSelection = this.impactOnSelection.bind(this);
        this.resetSelectedItems = this.resetSelectedItems.bind(this);
    }

    enableDropZones(state = false) {
        const { ko } = window;
        ko.utils.arrayForEach(this.groups(), (group) => {
            group.droppable(state);
            ko.utils.arrayForEach(group.containers(), (container) => {
                if (!container.protect) container.droppable(state);
            });
        });
    }

    moveAnimals(container, group) {
        const params = { parameters: true };
        if (container !== undefined) params.new_container = container.id();
        Object.values(this.selectedItemsIndex).forEach((item) => {
            if (item.parent.parent.id !== group.id && group !== undefined) params.new_group = group.id;
        });
        openDialog(this.rebuildUrl(params), {
            returns: {
                success: (frame) => {
                    window.Turbo.visit(window.location.href, { action: 'replace' });
                    frame.dialog('close');
                },
                invalid(frame, _data, _status, request) {
                    frame.html(request.responseText);
                },
            },
        });
    }

    // URL of the action with the selected animals (moving them by default)
    rebuildUrl(options) {
        const $ = window.jQuery;
        let baseUrl = options.base_url || $('a[data-target=animal_group_changing]').attr('href');
        const parameters = options.parameters || false;
        if (!options.reference_name) options.reference_name = 'animal';
        if (Object.keys(this.selectedItemsIndex).length && this.keeper_id) options.keeper_id = this.keeper_id;
        delete options.parameters;
        if (parameters) baseUrl += `&${$.param(options)}`;
        return baseUrl;
    }

    impactOnSelection() {
        const $ = window.jQuery;
        const ids = Object.keys(this.selectedItemsIndex).join(',');
        this.counter(Object.keys(this.selectedItemsIndex).length);
        $.post($('*[data-keep-animals-path]').first().data('keep-animals-path'), { id: ids }, (data) => {
            if (data.id != null && data.id) this.keeper_id = data.id;
        });
        return $.get($('*[data-matching-interventions-path]').first().data('matching-interventions-path'), { id: ids });
    }

    resetSelectedItems() {
        const $ = window.jQuery;
        Object.values(this.selectedItemsIndex).forEach((item) => item.checked(false));
        $.post($('*[data-keep-animals-path]').first().data('keep-animals-path'), { id: [] }, (data) => {
            if (data.id != null) this.keeper_id = undefined;
        });
        this.selectedItemsIndex = {};
    }
}

function unapplyBindings($node) {
    $node.find('*').each((_index, element) => window.jQuery(element).unbind());
    window.ko.cleanNode($node[0]);
}

export default class extends Controller {
    connect() {
        const $ = window.jQuery;
        this.unbinds = [
            onJQueryEvents(document, 'click', (event) => this.openDialog(event), 'a[data-toggle=dialog]'),
            onJQueryEvents(document, 'click', (event) => {
                $('[data-toggle=item-scope]').removeClass('active');
                $(event.currentTarget).data('scope', true).addClass('active');
                this.load();
                event.preventDefault();
            }, '[data-scoped-items]'),
            onPageLoad(() => {
                this.load();
                $('.golumn-columns').on('scroll.animal-golumns', () => $('.golumn-items-counter').css('right', -$('.golumn-columns').scrollLeft()));
            }),
            () => $('.golumn-columns').off('.animal-golumns'),
        ];
    }

    disconnect() {
        this.unbinds.forEach((unbind) => unbind());
    }

    load() {
        const $ = window.jQuery;
        const { ko } = window;
        const G = window.golumn;
        const element = $(this.element);
        const id = element.data('golumns');
        unapplyBindings($(document.body));
        window.app = new AnimalsBoard(id);
        const newContainer = (place, group) => {
            const container = new G.Container(place.id, place.name, [], group);
            container.items(ko.utils.arrayMap(place.animals, (animal) => new G.Item(animal.id, animal.name, animal.status, animal.sex, animal.show_path, container)));
            return container;
        };
        $.ajax('/backend/animals/load_animals', {
            type: 'GET',
            dataType: 'JSON',
            data: { golumn_id: id, scope: $('[data-scoped-items].active').data('scoped-items') },
            beforeSend: () => element.addClass('loading'),
            complete: () => element.removeClass('loading'),
            success: (data) => {
                const groups = ko.utils.arrayMap(data.groups, (jGroup) => {
                    const group = new G.Group(jGroup.id, jGroup.name, jGroup.edit_path, []);
                    group.containers(ko.utils.arrayMap(jGroup.places, (place) => newContainer(place, group)));
                    // Animals without place
                    if (jGroup.without_place) group.containers.push(newContainer(jGroup.without_place, group));
                    return group;
                });
                const withoutGroup = data.without_group;
                if (withoutGroup && withoutGroup.without_place) {
                    const group = new G.Group(withoutGroup.id, withoutGroup.name, withoutGroup.edit_path, []);
                    group.containers.push(newContainer(withoutGroup.without_place, group));
                    groups.push(group);
                }
                window.app.groups = ko.observableArray(groups);
                ko.applyBindings(window.app);
            },
        });
    }

    openDialog(event) {
        const $ = window.jQuery;
        const link = $(event.currentTarget);
        const dropdown = link.closest('.dropdown-menu').siblings('.dropdown-toggle');
        if (dropdown != null) dropdown.dropdown('toggle');
        openDialog(window.app.rebuildUrl({ base_url: event.currentTarget.getAttribute('href'), parameters: link.data('parameters'), reference_name: link.data('reference-name') }), {
            returns: {
                success: (frame) => {
                    frame.dialog('close');
                    if (link.data('refresh')) this.load();
                },
                invalid(frame, _data, _status, request) {
                    frame.html(request.responseText);
                },
            },
        });
        window.app.resetSelectedItems();
        return false;
    }
}
