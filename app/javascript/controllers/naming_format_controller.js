import { Controller } from '@hotwired/stimulus';
import { on } from 'lib/dom';
import { hideModal, showModal } from 'lib/ekylibre_modal';
import http from 'lib/http';

// Naming format forms (land parcels, analytic sequences): fields are labelled
// with their position, an example of name is computed from the chosen
// fields, and updating land parcel naming formats asks whether existing
// records must be renamed (former backend/naming_formats.js)
const fields = () => [...document.querySelectorAll('.nested-association .nested-fields')];
const fieldSelect = (field) => field.querySelector('.field-group .field-controls select');

const changeAllFieldsLabels = () => {
    fields().forEach((field, index) => {
        const select = fieldSelect(field);
        const label = select ? select.getAttribute('data-label') : undefined;
        field.querySelectorAll('.form-label').forEach((element) => { element.textContent = `${label} ${index + 1}`; });
    });
};

const showExample = () => {
    const params = new URLSearchParams();
    fields().forEach((field) => {
        const select = fieldSelect(field);
        params.append('fields_values[]', select ? select.value : '');
    });
    http.get(`/backend/naming_format_land_parcels/build_example?${params}`).then(({ data }) => {
        document.querySelectorAll('.naming-format-form .naming-format-example').forEach((example) => {
            example.innerHTML = `<h3><em></em>${data.example}</h3>`;
        });
    });
};

const submitWithRecordsUpdate = (update) => {
    document.querySelectorAll('.naming-format-form').forEach((form) => form.insertAdjacentHTML('beforeend', `<input type="hidden" name="update_records" value="${update}"/>`));
    const form = document.querySelector('.simple_form');
    if (form) form.requestSubmit();
    hideModal('#namingFormatModal');
};

export default class extends Controller {
    connect() {
        changeAllFieldsLabels();
        showExample();
        const bindings = [
            // On document, after the nested field is inserted or removed
            ['click', '.naming-format-form .nested-add', () => {
                const all = fields();
                const last = all[all.length - 1];
                const label = last ? last.querySelector('.form-label') : null;
                if (label) label.textContent = `${label.textContent} ${all.length}`;
                showExample();
            }],
            ['click', '.naming-format-form .nested-remove', (event) => {
                const association = event.target.closest('.nested-association');
                const first = association ? association.querySelector('.nested-fields') : null;
                if (first) first.querySelectorAll('.plus-sign').forEach((sign) => sign.remove());
                changeAllFieldsLabels();
                showExample();
            }],
            ['change', '.naming-format-form .field-group .field-controls select', () => showExample()],
            ['click', '.edit_naming_format_land_parcel .form-actions input[type="submit"]', (event) => {
                if (!document.querySelector('.naming-format-form input[type="hidden"][name="update_records"]')) {
                    event.preventDefault();
                    showModal('#namingFormatModal');
                }
            }],
            ['click', '#namingFormatModal .modal-footer .no-update-plans', () => submitWithRecordsUpdate(false)],
            ['click', '#namingFormatModal .modal-footer .update-plans', () => submitWithRecordsUpdate(true)],
        ];
        this.unbinds = bindings.map(([events, selector, handler]) => on(document, events, selector, handler));
    }

    disconnect() {
        this.unbinds.forEach((unbind) => unbind());
    }
}
