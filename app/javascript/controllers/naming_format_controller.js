import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';
import { hideModal, showModal } from 'lib/ekylibre_modal';

// Naming format forms (land parcels, analytic sequences): fields are labelled
// with their position, an example of name is computed from the chosen
// fields, and updating land parcel naming formats asks whether existing
// records must be renamed (former backend/naming_formats.js)
const $ = (...args) => window.jQuery(...args);

const changeAllFieldsLabels = () => {
    $('.nested-association .nested-fields').each((index, field) => {
        const label = $(field).find('.field-group .field-controls select').attr('data-label');
        $(field).find('.form-label').text(`${label} ${index + 1}`);
    });
};

const showExample = () => {
    const fieldsValues = { fields_values: [] };
    $('.nested-association .nested-fields').each((index, field) => {
        fieldsValues.fields_values.push($(field).find('.field-group .field-controls select').val());
    });
    window.jQuery.ajax({
        url: '/backend/naming_format_land_parcels/build_example',
        data: fieldsValues,
        success(data) {
            const example = $('.naming-format-form .naming-format-example');
            example.empty();
            example.append($(`<h3><em></em>${data.example}</h3>`));
        },
    });
};

const submitWithRecordsUpdate = (update) => {
    $('.naming-format-form').append(`<input type="hidden" name="update_records" value="${update}"/>`);
    $('.simple_form').submit();
    hideModal('#namingFormatModal');
};

export default class extends Controller {
    connect() {
        changeAllFieldsLabels();
        showExample();
        this.unbinds = [
            // On document, after cocoon inserted or removed the field
            onJQueryEvents(document, 'click', () => {
                const fields = $('.nested-association .nested-fields');
                const label = fields.last().find('.form-label');
                label.text(`${label.text()} ${fields.length}`);
                showExample();
            }, '.naming-format-form .nested-add'),
            onJQueryEvents(document, 'click', (event) => {
                $(event.target).closest('.nested-association').find('.nested-fields:first .plus-sign').remove();
                changeAllFieldsLabels();
                showExample();
            }, '.naming-format-form .nested-remove'),
            onJQueryEvents(document, 'change', () => showExample(), '.naming-format-form .field-group .field-controls select'),
            onJQueryEvents(document, 'click', (event) => {
                if ($('.naming-format-form input[type="hidden"][name="update_records"]').length < 1) {
                    event.preventDefault();
                    showModal('#namingFormatModal');
                }
            }, '.edit_naming_format_land_parcel .form-actions input[type="submit"]'),
            onJQueryEvents(document, 'click', () => submitWithRecordsUpdate(false), '#namingFormatModal .modal-footer .no-update-plans'),
            onJQueryEvents(document, 'click', () => submitWithRecordsUpdate(true), '#namingFormatModal .modal-footer .update-plans'),
        ];
    }

    disconnect() {
        this.unbinds.forEach((unbind) => unbind());
    }
}
