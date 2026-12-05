import { Controller } from '@hotwired/stimulus';
import { dispatch, setHTML } from 'lib/dom';
import http from 'lib/http';

// Content loaded asynchronously from its data-async-content URL, mainly
// dashboard cells (former backend/async_contents.js). The response is
// inserted with its scripts run, and the cell:load/cell:empty/cell:error
// events are dispatched for the charts and maps listening to them.
export default class extends Controller {
    connect() {
        if (this.loaded) return;
        this.loaded = true;
        const element = this.element;
        const container = element.closest('*[data-beehive-cell]') || element;
        const message = (text) => {
            const paragraph = document.createElement('p');
            paragraph.className = 'cell-message';
            paragraph.innerHTML = text;
            element.append(paragraph);
        };
        container.classList.add('loading');
        element.innerHTML = "<i class='cell-indicator'></i>";
        http.get(element.dataset.asyncContent, { headers: { Accept: 'text/html, */*; q=0.01' } }).then(({ data }) => {
            container.classList.remove('loading');
            if (!data || String(data).trim() === '') {
                container.classList.add('blank');
                message(element.dataset.asyncContentEmptyMessage);
                dispatch(element, 'cell:empty');
            } else {
                setHTML(element, data);
                dispatch(element, 'cell:load');
                dispatch(window, 'resize');
            }
        }).catch((error) => {
            console.error(`Error while retrieving ${element.dataset.asyncContent} cell content: ${error.message}`);
            container.classList.remove('loading');
            container.classList.add('errored');
            message(element.dataset.asyncContentErrorMessage);
            dispatch(element, 'cell:error');
        });
    }
}
