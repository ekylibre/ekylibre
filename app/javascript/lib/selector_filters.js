// Selectors depending on others (former selector.js): details of the
// selected record (data-add-details, at the date of data-add-details-on) and
// selectors filtered by the selected record (data-filter-unroll).
import { dispatchSelector, selectorFor } from 'lib/selector';
import { elements, query } from 'lib/dom';
import http from 'lib/http';
import { I18n } from 'services/i18n';

const nextValue = (input) => {
    const next = input.nextElementSibling;
    return next && next.matches('.selector-value') ? next.value : undefined;
};

export function displayDetails(target) {
    const input = elements(target)[0];
    if (!input) return;
    const cell = input.closest('td');
    if (cell) {
        cell.querySelectorAll('.added-details').forEach((details) => details.remove());
        cell.classList.remove('with-details');
    }
    const id = nextValue(input);
    const form = input.closest('form');
    const dateField = form ? query(input.dataset.addDetailsOn, form)[0] : null;
    const date = dateField ? dateField.value : undefined;
    if (!id || !date) return;
    const url = `${input.dataset.addDetails.replace(/:id/, id)}?date=${date}`;
    http.get(url, { headers: { Accept: 'text/html, */*; q=0.01' } }).then(({ data }) => {
        const selector = input.closest('.selector');
        if (selector) selector.insertAdjacentHTML('beforeend', data);
        if (cell) cell.classList.add('with-details');
    });
}

export const filterableUnroll = {
    filter(target, options = {}) {
        const filtering = elements(target)[0];
        const filterId = selectorFor(filtering).value();
        if (!filterId) return undefined;
        const filtered = this.filteredUnrolls(filtering);
        if (!filtered.length) return undefined;
        const url = filtered[0].dataset.filtersUrl;
        const params = { ...this.values(filtered, filtering), filter_id: filterId };
        return http.get(url, { params }).then(({ data }) => {
            this.enable(filtered, filtering, options.stayDisabled);
            if (data.scope_url) filtered.forEach((input) => input.setAttribute('data-selector', data.scope_url));
            if (data.new_url) filtered.forEach((input) => input.setAttribute('data-selector-new-item', data.new_url));
            this.clear(filtered, data.clear);
            if (data.disable) this.disable(filtered, filtering, data.disable);
        }).catch((error) => {
            this.disable(filtered, filtering, I18n.translate('front-end.unroll.server_error'));
            console.error('Error while trying to filter an unroll', error);
        });
    },

    message(filtered, filtering, text) {
        const container = filtered[0].dataset.msgContainer;
        if (!container) return;
        const parent = filtered[0].closest(filtering.dataset.parent);
        if (parent) query(container, parent).forEach((element) => { element.textContent = text; });
    },

    enable(filtered, filtering, stayDisabled) {
        if (!stayDisabled) {
            filtered.forEach((input) => {
                input.disabled = false;
                const siblings = [...input.parentElement.children].filter((child) => child !== input);
                if (siblings.length) siblings[siblings.length - 1].classList.remove('disabled');
            });
        }
        this.message(filtered, filtering, '');
    },

    disable(filtered, filtering, text) {
        filtered.forEach((input) => { input.disabled = true; });
        this.message(filtered, filtering, text);
    },

    clear(filtered, clear) {
        if (clear) {
            selectorFor(filtered[0]).clear(false);
        } else {
            filtered.forEach((input) => dispatchSelector(input, 'selector:change', { selected: null, wasInitializing: null, options: { manuallyTriggered: true } }));
        }
    },

    filteredUnrolls(filtering) {
        const parent = filtering.closest(filtering.dataset.parent);
        return parent ? query(filtering.dataset.filterUnroll, parent) : [];
    },

    values(filtered, filtering) {
        const retrievedIds = filtering.dataset.retrieveUnroll ? query(filtering.dataset.retrieveUnroll).map((input) => selectorFor(input).value()) : [];
        return { retrieved_ids: retrievedIds, selected_value: nextValue(filtered[0]) };
    },
};
