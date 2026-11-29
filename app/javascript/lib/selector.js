// Selectors of records loaded from an unroll action (former selector.js
// jQuery UI widget): an input[data-selector] gets a drop down menu of the
// records matching its text and a hidden .selector-value field holding the
// chosen id. Set up by the selectors controller (setUpSelector), used with
// selectorFor(element).value(), .clear(), .check()…
//
// Events are dispatched (bubbling) on the input and on the value field, with
// details in event.detail (read them with selectorDetail(event)):
//   selector:change { selected, wasInitializing, options }, selector:set
//   { wasInitializing }, selector:clear, selector:cleared,
//   selector:initialized, selector:created, selector:menu-opened and
//   selector:menu-closed; unroll:selector:change, unroll:menu-opened and
//   unroll:menu-closed have the selector in detail.unroll.
import { closeDialog, dialogSettings, openDialog, setDialogContent } from 'lib/dialog';
import http from 'lib/http';
import { query } from 'lib/dom';

const instances = new WeakMap();
const elementOf = (target) => target;
const visible = (element) => element.style.display !== 'none';

// Selector of the input, set up if needed for the inputs
// inserted and used in the same task (nested fields filled by a script)
export function selectorFor(target) {
    const element = elementOf(target);
    if (!element) return undefined;
    if (!instances.has(element) && element.matches && element.matches('input[data-selector]')) return new Selector(element);
    return instances.get(element);
}

export function hasSelector(target) {
    const element = elementOf(target);
    return !!element && instances.has(element);
}

export function dispatchSelector(target, name, detail = {}) {
    const element = elementOf(target);
    if (element) element.dispatchEvent(new CustomEvent(name, { bubbles: true, detail }));
}

// Details of a selector event (selected, wasInitializing, options), or
// built from the given arguments
export function selectorDetail(event, ...args) {
    const { detail } = event;
    if (detail && typeof detail === 'object') return detail;
    return { selected: args[0], wasInitializing: args[1], options: args[2] || {} };
}

function create(tag, attributes) {
    const element = document.createElement(tag);
    Object.entries(attributes).forEach(([name, value]) => {
        if (value !== undefined && value !== null) element.setAttribute(name, value);
    });
    return element;
}

let documentListener = false;
function closeMenusOnMousedown(event) {
    const target = event.target;
    if (target instanceof Element && (target.classList.contains('items-list') || target.classList.contains('selector-dropdown'))) return;
    document.querySelectorAll('input[data-selector]').forEach((input) => {
        const selector = instances.get(input);
        if (selector) selector.focusOut();
    });
}

export class Selector {
    constructor(element) {
        this.element = element;
        this.id = null;
        this.lastSearch = element.value;
        const parent = element.parentElement;
        if (parent && parent.classList.contains('selector')) {
            this.dropDownButton = parent.querySelector('.selector-dropdown[rel="dropdown"]');
            this.dropDownMenu = parent.querySelector('.selector-choices-list');
            this.valueField = parent.querySelector('.selector-value');
        } else {
            const wrapper = create('div', { class: 'selector' });
            element.before(wrapper);
            wrapper.append(element);
            element.setAttribute('autocomplete', 'off');
            element.classList.add('selector-search');
            this.dropDownButton = create('a', { href: `#${element.id}`, rel: 'dropdown', tabindex: -1, class: 'selector-dropdown btn btn-secondary dropdown-toggle sr-only' });
            element.after(this.dropDownButton);
            this.dropDownMenu = create('div', { class: 'items-menu selector-choices-list' });
            this.dropDownMenu.style.display = 'none';
            element.after(this.dropDownMenu);
            if (element.dataset.valueField != null) {
                this.valueField = query(element.dataset.valueField)[0];
            } else {
                this.valueField = create('input', { type: 'hidden', name: element.getAttribute('name'), class: 'selector-value', 'data-parameter-name': element.getAttribute('data-value-parameter-name') });
                element.after(this.valueField);
            }
            element.removeAttribute('name');
            if (element.getAttribute('required') === 'true') this.valueField.setAttribute('required', 'true');
            if (!this.valueField.value) this.valueField.setAttribute('value', element.value);
        }
        instances.set(element, this);
        element.addEventListener('keypress', (event) => this.keypress(event));
        element.addEventListener('keyup', (event) => this.keyup(event));
        if (this.dropDownButton) this.dropDownButton.addEventListener('click', (event) => this.buttonClick(event));
        this.dropDownMenu.addEventListener('click', (event) => {
            const item = event.target.closest('ul li.item');
            const footer = event.target.closest('.item-footer');
            if (item) {
                event.preventDefault();
                event.stopPropagation();
                this.choose();
            } else if (footer) {
                event.preventDefault();
                event.stopPropagation();
                this.choose(event.target);
            }
        });
        this.dropDownMenu.addEventListener('mouseover', (event) => {
            const item = event.target.closest('ul li.item');
            if (!item) return;
            item.closest('ul').querySelectorAll('li.item.selected').forEach((selected) => selected.classList.remove('selected'));
            item.classList.add('selected');
        });
        if (!documentListener) {
            documentListener = true;
            document.addEventListener('mousedown', closeMenusOnMousedown);
        }
        this.initializing = true;
        if (this.valueField.value) {
            this.set(this.valueField.value, true, false, { stayDisabled: true });
        } else if (element.value) {
            this.set(element.value, true);
        } else {
            this.initializing = false;
        }
        element.widgetInitialized = true;
        dispatchSelector(element, 'selector:created');
    }

    value(newValue, triggerEvents = false, callback = false) {
        if (newValue === null || newValue === undefined || newValue === '') {
            const value = parseInt(this.valueField.value, 10);
            return Number.isNaN(value) ? null : value;
        }
        return this.set(newValue, triggerEvents, callback);
    }

    set(id, triggerEvents = false, callback = false, options = {}) {
        if (id === null || id === undefined || id === '') {
            this.initializing = false;
            return this.valueField.value;
        }
        const url = this.sourceURL();
        http.get(url, { params: { id } }).then(({ data }) => {
            const item = (typeof data === 'string' ? JSON.parse(data) : data)[0];
            if (item != null) {
                this.select(item.id, item.label, triggerEvents, null, options);
                if (callback !== false) callback();
            } else {
                console.warn(`JSON cannot be parsed. Get: ${JSON.stringify(data)}.`);
            }
        }).catch((error) => {
            // eslint-disable-next-line no-alert
            alert(`Cannot get details of item on ${url} (${error.response ? error.response.status : ''}): ${error.message}`);
        });
        return this;
    }

    url(newURL) {
        return this.sourceURL(newURL);
    }

    sourceURL(newURL) {
        if (newURL === null || newURL === undefined || newURL === '') return this.element.getAttribute('data-selector');
        this.element.setAttribute('data-selector', newURL);
        return this;
    }

    clear(triggerChange = true) {
        this.element.value = '';
        this.valueField.value = '';
        if (triggerChange) dispatchSelector(this.element, 'selector:change', { selected: null, wasInitializing: false, options: {} });
        dispatchSelector(this.element, 'selector:clear');
        return this;
    }

    // Checks that the current selection is valid, selects the first record
    // if there is none
    check() {
        const id = this.valueField.value;
        if (!id) {
            this.autoselect();
        } else {
            http.get(this.sourceURL(), { params: { ids: [id] } }).then(({ data }) => {
                if (data.length <= 0) this.autoselect();
            }).catch((error) => console.error(`Cannot get details of item on ${this.sourceURL()}: ${error.message}`));
        }
        return this;
    }

    autoselect() {
        return http.get(this.sourceURL(), { params: { limit: 1 } }).then(({ data }) => {
            if (data != null && data[0] != null) {
                this.set(data[0].id, true);
            } else {
                this.clear();
            }
        }).catch((error) => console.error(`Cannot get details of item on ${this.sourceURL()}: ${error.message}`));
    }

    select(id, label, triggerEvents = false, selectedElement = null, options = {}) {
        this.lastSearch = label;
        const length = 4 * Math.round(Math.round(1.11 * label.length) / 4);
        this.element.setAttribute('size', length < 20 ? 20 : Math.min(length, 80));
        this.element.value = label;
        this.valueField.itemLabel = label;
        this.valueField.value = id;
        this.id = parseInt(id, 10);
        if (visible(this.dropDownMenu)) this.closeMenu();
        if (!Selector.editedMode) {
            const wasInitializing = this.initializing;
            if (this.initializing) {
                dispatchSelector(this.valueField, 'selector:initialized');
                dispatchSelector(this.element, 'selector:initialized');
                this.initializing = false;
            }
            if (triggerEvents === true) {
                dispatchSelector(this.valueField, 'selector:change', { selected: null, wasInitializing, options });
                dispatchSelector(this.valueField, 'unroll:selector:change', { unroll: this, wasInitializing });
                dispatchSelector(this.element, 'selector:change', { selected: selectedElement, wasInitializing, options });
                dispatchSelector(this.element, 'unroll:selector:change', { unroll: this, wasInitializing });
            }
            dispatchSelector(this.valueField, 'selector:set', { wasInitializing });
            dispatchSelector(this.element, 'selector:set', { wasInitializing });
        }
        Selector.editedMode = false;
        const redirect = this.element.dataset.redirectOnChangeUrl;
        const param = this.element.id;
        if (redirect && param && id) {
            const form = this.element.closest('form');
            const url = `${redirect}?${param}=${id}`;
            if (!form || form.dataset.dialog === undefined) {
                window.location = url;
            } else {
                const settings = dialogSettings(form.dataset.dialog);
                const returns = (settings && settings.returns) || {
                    success(frame) { closeDialog(frame); },
                    invalid(frame, _data, _status, request) { setDialogContent(frame, request.responseText); },
                };
                openDialog(url, { returns, inherit: form.dataset.dialog });
            }
        }
        return this;
    }

    openMenu(search) {
        const params = {};
        if (search != null) params.q = search;
        if (this.element.dataset.selectorNewItem) params.insert = 1;
        if (this.element.dataset.with) {
            query(this.element.dataset.with).forEach((field) => {
                const name = field.dataset.parameterName || field.getAttribute('name') || field.id;
                if (name != null) params[name] = field.value || field.innerHTML.trim();
            });
        }
        const url = this.sourceURL();
        return http.get(url, { params, headers: { Accept: 'text/html, */*; q=0.01' } }).then(({ data }) => {
            this.dropDownMenu.innerHTML = data;
            if (data.length > 0) {
                this.dropDownMenu.style.display = 'block';
                dispatchSelector(this.element, 'selector:menu-opened');
                dispatchSelector(this.element, 'unroll:menu-opened', { unroll: this });
            } else {
                this.dropDownMenu.style.display = 'none';
            }
        }).catch((error) => {
            // eslint-disable-next-line no-alert
            alert(`Selector failure on ${url}: ${error.message}`);
        });
    }

    close() {
        return this.closeMenu();
    }

    closeMenu() {
        let search;
        if (this.element.getAttribute('required') === 'true') {
            // Restores the last value if possible
            if (this.valueField.value.length > 0) search = this.valueField.itemLabel;
        } else if (this.element.value.length <= 0) {
            this.valueField.value = '';
            search = '';
        } else if (this.valueField.value.length > 0) {
            search = this.valueField.itemLabel;
        }
        this.lastSearch = search;
        this.element.value = search === undefined ? '' : search;
        if (visible(this.dropDownMenu)) {
            this.dropDownMenu.style.display = 'none';
            dispatchSelector(this.element, 'selector:menu-closed');
            dispatchSelector(this.element, 'unroll:menu-closed', { unroll: this });
        }
        return true;
    }

    choose(chosen) {
        const selected = chosen || this.dropDownMenu.querySelector('ul li.item.selected');
        if (!selected) {
            console.log('No selected item to choose...');
            return this;
        }
        if (selected.matches('[data-item-label][data-item-id]')) {
            this.select(selected.dataset.itemId, selected.dataset.itemLabel, true, selected);
        } else if (selected.matches('[data-new-item]')) {
            window.ekylibre.Dialog.open(this.element.dataset.selectorNewItem, {
                success: (response) => this.set(response.headers['x-saved-record-id'], true),
                error: (response) => console.error('Selector dialog error', response),
            });
        } else {
            console.log("Don't known how to manage this option", selected);
            // eslint-disable-next-line no-alert
            alert("Don't known how to manage this option");
        }
        return this;
    }

    keypress(event) {
        const code = event.keyCode || event.which;
        if (code === 13 || code === 10) { // Enter
            if (visible(this.dropDownMenu)) {
                this.choose();
                event.preventDefault();
                event.stopPropagation();
            }
        } else if (code === 40 && !visible(this.dropDownMenu)) { // Down
            this.openMenu(this.element.value);
            event.preventDefault();
            event.stopPropagation();
        }
    }

    keyup(event) {
        const code = event.keyCode || event.which;
        const search = this.element.value;
        if (this.lastSearch !== search) {
            if (this.searchRequestTimeout != null) window.clearTimeout(this.searchRequestTimeout);
            this.searchRequestTimeout = window.setTimeout(() => {
                if (search.length > 0) {
                    this.openMenu(search);
                } else {
                    this.closeMenu();
                }
            }, 500);
            this.lastSearch = search;
        } else if (visible(this.dropDownMenu)) {
            const selected = this.dropDownMenu.querySelector('ul li.selected.item');
            if (code === 27) { // Escape
                this.closeMenu();
            } else if (!selected) {
                const first = this.dropDownMenu.querySelector('ul li.item');
                if (first) first.classList.add('selected');
            } else if (code === 40 && selected.nextElementSibling) { // Down
                selected.classList.remove('selected');
                selected.nextElementSibling.classList.add('selected');
            } else if (code === 38 && selected.previousElementSibling) { // Up
                selected.classList.remove('selected');
                selected.previousElementSibling.classList.add('selected');
            }
        }
        if ((code === 46 || code === 8) && this.element.value.length === 0) { // Backspace or delete
            this.valueField.value = '';
            dispatchSelector(this.valueField, 'selector:cleared');
            dispatchSelector(this.element, 'selector:cleared');
        }
    }

    focusOut() {
        setTimeout(() => this.closeMenu(), 300);
        return true;
    }

    buttonClick(event) {
        event.preventDefault();
        event.stopPropagation();
        if (visible(this.dropDownMenu)) {
            this.closeMenu();
        } else if (!this.element.disabled) {
            this.openMenu();
        }
    }
}

// Sets the selector up on the input (once)
export function setUpSelector(target) {
    const element = elementOf(target);
    if (!element || instances.has(element)) return selectorFor(element);
    return new Selector(element);
}

// Inputs of the page and the inserted ones are set up (once)
let observer = null;
export function setUpSelectors(root = document) {
    root.querySelectorAll('input[data-selector]').forEach((input) => setUpSelector(input));
    if (observer) return;
    observer = new MutationObserver((mutations) => mutations.forEach((mutation) => mutation.addedNodes.forEach((node) => {
        if (!(node instanceof Element)) return;
        if (node.matches('input[data-selector]')) setUpSelector(node);
        node.querySelectorAll('input[data-selector]').forEach((input) => setUpSelector(input));
    })));
    observer.observe(document.documentElement, { childList: true, subtree: true });
}
