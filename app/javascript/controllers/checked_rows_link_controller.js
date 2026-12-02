import { Controller } from '@hotwired/stimulus';
import { on, toggle } from 'lib/dom';

// Link completed with the IDs of the list rows checked in the check boxes
// matching data-complete-link-with-checked-row-ids (parameter named after the
// link name). Its .action-form container is shown (data-show-if-checked) or
// enabled (data-enable-if-checked) depending on the number of checked rows:
// "any" or "two-or-more" with unbalanced totals (former form/links.js)
export default class extends Controller {
    connect() {
        this.selector = this.element.dataset.completeLinkWithCheckedRowIds;
        this.unbind = on(document, 'change', this.selector, (_event, checkbox) => this.update(checkbox));
    }

    disconnect() {
        this.unbind();
    }

    update(checkbox) {
        const link = this.element;
        const paramName = link.getAttribute('name');
        let url = link.getAttribute('href');
        let ids = idsFromUrl(url, paramName);
        ids = addOrRemoveIds(checkbox, ids, document.querySelectorAll(this.selector));
        url = urlWithIds(url, ids, paramName);
        link.setAttribute('href', url);
        toggleActions(link, ids.length, 'showIfChecked', (form, shown) => toggle(form, shown));
        toggleActions(link, ids.length, 'enableIfChecked', (form, enabled) => form.classList.toggle('disabled', !enabled));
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
    const row = checkbox.closest('tr');
    const attrId = row ? row.getAttribute('id') : null;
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
        update(id, checkbox.checked);
    } else if (checkbox.matches('*[data-list-selector="all"]')) {
        checkboxes.forEach((other) => {
            const otherId = rowId(other);
            if (otherId !== null) update(otherId, checkbox.checked);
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
        optionalParameters = idsArray.substring(idsArray.indexOf('&'));
        idsArray = idsArray.split('&')[0];
    }
    const paramToSplit = (url.indexOf(`?${paramName}`) > 0 ? '?' : '&') + paramName;
    let base = url.split(paramToSplit)[0];
    base += base.indexOf('?') < 0 ? '?' : '&';
    return `${base}${paramName}=${ids.join(',')}${optionalParameters}`;
};

const toggleActions = (link, count, mode, apply) => {
    const showMode = link.dataset[mode];
    const actionForm = link.closest('.action-form');
    if (!actionForm) return;
    const text = (selector) => (document.querySelector(selector) || {}).textContent;
    if (showMode === 'any') {
        apply(actionForm, count !== 0);
    } else if (showMode === 'two-or-more') {
        apply(actionForm, count >= 2 && text('#total-credit') !== text('#total-debit'));
    }
};
