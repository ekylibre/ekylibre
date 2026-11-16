import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

// Link completed with the IDs of the list rows checked in the check boxes
// matching data-complete-link-with-checked-row-ids (parameter named after the
// link name). Its .action-form container is shown (data-show-if-checked) or
// enabled (data-enable-if-checked) depending on the number of checked rows:
// "any" or "two-or-more" with unbalanced totals (former form/links.js)
export default class extends Controller {
    connect() {
        this.selector = this.element.dataset.completeLinkWithCheckedRowIds;
        this.unbind = onJQueryEvents(document, 'change', (event) => this.update(event.currentTarget), this.selector);
    }

    disconnect() {
        this.unbind();
    }

    update(checkbox) {
        const $ = window.jQuery;
        const link = $(this.element);
        const paramName = link.attr('name');
        let url = link.attr('href');
        let ids = idsFromUrl(url, paramName);
        ids = addOrRemoveIds($(checkbox), ids, $(this.selector));
        url = urlWithIds(url, ids, paramName);
        link.attr('href', url);
        toggleActions(link, ids.length, 'show-if-checked', (form, on) => form.toggle(on));
        toggleActions(link, ids.length, 'enable-if-checked', (form, on) => form.toggleClass('disabled', !on));
    }
}

const idsFromUrl = (url, paramName) => {
    if (url.indexOf('?') > 1) {
        for (const parameter of url.split('?')[1].split('&')) {
            const [name, value] = parameter.split('=');
            if (name === paramName && value !== '' && value !== undefined) return value.split(',').map(Number);
        }
    }
    return [];
};

const rowId = (checkbox) => {
    const attrId = checkbox.closest('tr').attr('id');
    return attrId == null ? null : parseInt(attrId.substring(1), 10);
};

const addOrRemoveIds = (checkbox, ids, checkboxes) => {
    const update = (id, checked) => {
        if (checked) {
            ids.push(id);
        } else {
            ids.splice(ids.indexOf(id), 1);
        }
    };
    const id = rowId(checkbox);
    if (id !== null) {
        update(id, checkbox.is(':checked'));
    } else if (checkbox.is('*[data-list-selector="all"]')) {
        const checked = checkbox.is(':checked');
        checkboxes.each(function () {
            const other = rowId(window.jQuery(this));
            if (other !== null) update(other, checked);
        });
    }
    return ids;
};

const urlWithIds = (url, ids, paramName) => {
    if (url.indexOf(paramName) < 0) {
        return `${url}${url.indexOf('?') < 0 ? '?' : '&'}${paramName}=${ids.join(',')}`;
    }
    let idsArray = url.split(paramName)[1];
    let optionalParameters = '';
    if (idsArray.indexOf('&') > 0) {
        // The former code read an undefined variable here and failed
        optionalParameters = idsArray.substring(idsArray.indexOf('&'));
        idsArray = idsArray.split('&')[0];
    }
    const paramToSplit = (url.indexOf(`?${paramName}`) > 0 ? '?' : '&') + paramName;
    let base = url.split(paramToSplit)[0];
    base += base.indexOf('?') < 0 ? '?' : '&';
    return `${base}${paramName}=${ids.join(',')}${optionalParameters}`;
};

const toggleActions = (link, count, mode, apply) => {
    const $ = window.jQuery;
    const showMode = link.data(mode);
    const actionForm = link.closest('.action-form');
    if (showMode === 'any') {
        apply(actionForm, count !== 0);
    } else if (showMode === 'two-or-more') {
        apply(actionForm, count >= 2 && $('#total-credit').text() !== $('#total-debit').text());
    }
};
