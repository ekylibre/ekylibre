// Phytosanitary products of intervention forms: allowed mentions, badges and
// messages, usages and doses (former backend/interventions_phyto.js).
// Installed by the interventions controller: `on` binds document handlers
// (called with the event and the matched element) removed on disconnect.
import { nestedItem } from 'lib/nested_fields';
import { dispatchSelector, selectorDetail, selectorFor } from 'lib/selector';
import { mapEditorFor } from 'lib/map_editor';
import { StateBadgeSet } from 'components/state_badge_set';
import { data, dispatch, hide, show, toParams } from 'lib/dom';
import http from 'lib/http';
import moment from 'moment';
import _ from 'lodash';

const one = (root, selector) => (root ? root.querySelector(selector) : null);
const all = (root, selector) => (root ? [...root.querySelectorAll(selector)] : []);
const valueOf = (element) => (element ? element.value : undefined);
// Value field following a selector input
const selectorValueField = (input) => {
    const next = input ? input.nextElementSibling : null;
    return next && next.matches('.selector-value') ? next : null;
};
const selectorValue = (input) => (input && selectorFor(input) ? selectorFor(input).value() : undefined);
const postJSON = (url, values) => http.post(url, toParams(values), { headers: { Accept: 'application/json' } }).then(({ data: result }) => result);
const productInputs = () => [...document.querySelectorAll("[data-selector-id='intervention_input_product_id']")];
const activeMedicines = () => [...document.querySelectorAll('.nested-plant_medicine')].filter((element) => !element.classList.contains('removed-nested-fields'));

export function install({ on }) {

    const retrieveTargetsData = () => [...document.querySelectorAll('[data-phytosanitary-target]')]
        .filter((element) => !element.classList.contains('removed-nested-fields'))
        .map((element) => ({
            id: valueOf(selectorValueField(one(element, "[data-selector-id='intervention_target_product_id']"))),
            shape: valueOf(one(element, '.intervention_targets_working_zone input')) || valueOf(one(element, '.intervention_group_parameters_targets_working_zone input')),
            working_zone_area_value: valueOf(one(element, '.intervention_targets_working_zone_area input')) || valueOf(one(element, '.intervention_group_parameters_targets_working_zone_area input')),
        }));

    const dates = (selector) => [...document.querySelectorAll(selector)].map((input) => (input.value ? new Date(input.value) : null)).filter(Boolean);
    const retrieveMaxStoppedAt = () => moment(_.max(dates(".intervention-stopped-at[type='hidden']")));

    let sprayingMap;

    const productsInfos = {
        display() {
            if (this.debouncedDisplay == null) this.debouncedDisplay = _.debounce(this.displayNow.bind(this), 400);
            return this.debouncedDisplay();
        },

        displayNow() {
            if (this.inFlight) this.inFlight.abort();
            document.querySelectorAll('.nested-plant_medicine').forEach((field) => this.clear(field));
            const values = this.retrieveValues();
            const controller = new AbortController();
            this.inFlight = controller;
            return http.post('/backend/registered_phytosanitary_products/get_products_infos', toParams(values), { headers: { Accept: 'application/json' }, signal: controller.signal })
                .then(({ data: result }) => {
                    Object.entries(result || {}).forEach(([id, infos]) => {
                        document.querySelectorAll(`.selector-value[value='${id}']`).forEach((value) => {
                            const productField = value.closest('.nested-plant_medicine');
                            if (!productField) return;
                            this.displayAllowedMentions(productField, infos.allowed_mentions);
                            this.displayBadge(productField, infos.state, infos.check_conditions);
                            this.displayMessages(productField, infos.messages);
                        });
                    });
                })
                .catch(() => {})
                .finally(() => { if (this.inFlight === controller) this.inFlight = null; });
        },

        displayAllowedMentions(productField, allowedMentions) {
            const selector = one(productField, '.intervention_inputs_product .selector');
            all(productField, 'span.allowed-mentions').forEach((mentions) => { if (selector) selector.after(mentions); });
            (allowedMentions || []).forEach((mention) => show(all(productField, `#${mention}`)));
        },

        displayBadge(productField, state, checkConditions) {
            new StateBadgeSet(all(productField, '#intervention-products-badges')).setState(state);
            if (checkConditions) show(all(productField, '.input-authorization__text'));
        },

        displayMessages(productField, messages) {
            Object.entries(messages || {}).forEach(([key, value]) => {
                if (key === 'usage') {
                    all(productField, '.intervention_inputs_usage .field-controls .lights-message').forEach((message) => { message.innerHTML = '<span id="usage-authorization-message"></span>'; });
                }
                all(productField, `#${key}-authorization-message`).forEach((message) => { message.innerHTML = value.join('<br>'); });
            });
        },

        clear(productField) {
            hide(all(productField, '.allowed-mentions img'));
            new StateBadgeSet(all(productField, '#intervention-products-badges')).setState(null);
            hide(all(productField, '.input-authorization__text'));
            all(productField, '#product-authorization-message').forEach((message) => { message.innerHTML = ''; });
        },

        retrieveValues() {
            const productsData = activeMedicines().map((element) => ({
                product_id: element.querySelector('.intervention_inputs_product input.selector-value').value,
                usage_id: element.querySelector('.intervention_inputs_usage input.selector-value').value,
                quantity: element.querySelector('.intervention_inputs_quantity input').value,
                unit_name: element.querySelector('.intervention_inputs_quantity select').selectedOptions[0].dataset.handlerUnit,
                input_id: element.querySelector('#intervention_parameter_id').value,
                live_data: element.querySelector('.intervention_inputs_using_live_data input').value,
            }));
            return {
                products_data: productsData.filter((product) => product.product_id !== ''),
                targets_data: retrieveTargetsData().filter((target) => target.id !== ''),
                intervention_id: valueOf(document.querySelector('input#intervention_id')),
                intervention_started_at: moment(_.min(dates(".intervention-started-at[type='hidden']"))).format(),
                intervention_stopped_at: retrieveMaxStoppedAt().format(),
            };
        },
    };

    const commonValues = (productField) => ({
        product_id: selectorValue(one(productField, "[data-selector-id='intervention_input_product_id']")),
        targets_data: retrieveTargetsData(),
        intervention_id: valueOf(document.querySelector('input#intervention_id')),
        input_id: valueOf(one(productField, '#intervention_parameter_id')),
        live_data: valueOf(one(productField, '.intervention_inputs_using_live_data input')),
    });

    const displayLights = (controls, application) => Object.entries(application || {}).forEach(([key, value]) => {
        all(controls, '.lights').forEach((lights) => lights.classList.add(`lights-${key}`));
        all(controls, '.lights-message').forEach((message) => {
            if (key === 'stop') message.classList.add('warning');
            message.textContent = `${value}`;
        });
    });

    const usageMainInfos = {
        display(input, productField) {
            this.clear(productField);
            all(productField, "input[data-intervention-field='quantity-value']").forEach((element) => dispatch(element, 'input'));
            const usageId = valueOf(selectorValueField(input));
            if (!usageId) return undefined;
            const values = { ...commonValues(productField), intervention_stopped_at: retrieveMaxStoppedAt().format() };
            return postJSON(`/backend/registered_phytosanitary_usages/${usageId}/get_usage_infos`, values).then((result) => {
                this.displayInfos(productField, result.usage_infos);
                displayLights(input.closest('.field-controls'), result.usage_application);
                this.displayAuthorizationDisclaimer(productField, result.modified);
                sprayingMap.refresh();
            });
        },

        displayAuthorizationDisclaimer(productField, modified) {
            if (!modified) return;
            hide([...document.querySelectorAll('.authorization-disclaimer--past')]);
            show([...document.querySelectorAll('.authorization-disclaimer--present')]);
            all(productField, '.intervention_inputs_using_live_data input').forEach((input) => { input.value = true; });
        },

        displayInfos(productField, infos) {
            Object.entries(infos || {}).forEach(([key, initialValue]) => {
                let value = initialValue;
                if (key === 'usage_conditions' && value !== null) value = value.replace(/\n/, '<br />');
                all(productField, `[data-usage-attribute='${key}']`).forEach((element) => { element.innerHTML = value || '-'; });
            });
            show(all(productField, '.usage-infos-container'));
        },

        clear(productField) {
            all(productField, '.lights').forEach((lights) => lights.classList.remove('lights-go', 'lights-caution', 'lights-stop'));
            all(productField, '.lights-message').forEach((message) => {
                message.classList.remove('warning');
                message.textContent = '';
            });
            all(productField, '#product-authorization-message').forEach((message) => { message.textContent = ''; });
            hide(all(productField, '.usage-infos-container'));
        },
    };

    const usageDoseInfos = {
        displayAll() {
            document.querySelectorAll('.nested-plant_medicine').forEach((field) => this.display(one(field, "input[data-intervention-field='quantity-value']"), field));
        },

        display(quantityInput, productField) {
            const medicine = quantityInput ? quantityInput.closest('.nested-plant_medicine') : productField;
            all(medicine, '.intervention_inputs_quantity .lights').forEach((lights) => lights.classList.remove('lights-go', 'lights-caution', 'lights-stop'));
            all(medicine, '.intervention_inputs_quantity .lights-message').forEach((message) => message.classList.remove('warning'));
            const usageId = valueOf(selectorValueField(one(productField, "[data-selector-id='intervention_input_usage_id']")));
            if (!usageId) return undefined;
            const select = one(productField, '.intervention_inputs_quantity select');
            const values = {
                ...commonValues(productField),
                quantity: valueOf(one(productField, '.intervention_inputs_quantity input')),
                unit_name: select && select.selectedOptions[0] ? select.selectedOptions[0].dataset.handlerUnit : undefined,
                spray_volume: valueOf(one(productField, "[data-intervention-field='spray-volume']")),
            };
            if (!values.product_id || !values.quantity || !values.unit_name || !values.targets_data) return undefined;
            return postJSON(`/backend/registered_phytosanitary_usages/${usageId}/dose_validations`, values).then((result) => {
                displayLights(one(medicine, '.intervention_inputs_quantity'), result.dose_validation);
                usageMainInfos.displayAuthorizationDisclaimer(productField, result.modified);
            });
        },
    };

    sprayingMap = {
        refresh() {
            const value = this.retrieveValue();
            // Usages chosen (jQuery map() dropped the empty values)
            const usages = [...document.querySelectorAll("[data-selector-id='intervention_input_usage_id']")].map(selectorValue).filter((id) => id != null);
            document.querySelectorAll('[data-map-editor]').forEach((element) => {
                const editor = mapEditorFor(element);
                if (!editor) return;
                if (value && usages.length) {
                    editor.displayOptionalOverlay(`aquatic_nta_${value}`);
                } else if (!value && usages.length) {
                    editor.hideOptionalOverlays();
                } else {
                    const defaultOverlay = (data(element, 'mapEditor') || {}).default_optional_data;
                    if (defaultOverlay) editor.displayOptionalOverlay(defaultOverlay);
                }
            });
        },

        // Largest untreated aquatic buffer of the usages (formerly
        // Math.max(array), NaN as soon as two usages had one)
        retrieveValue() {
            const values = [...document.querySelectorAll("[data-usage-attribute='untreated_buffer_aquatic']")].map((element) => parseFloat(element.textContent)).filter((value) => !Number.isNaN(value));
            return values.length === 0 ? null : Math.max(...values);
        },
    };

    const productListManager = {
        retrieveProductsIds() {
            return activeMedicines().map((element) => valueOf(element.querySelector('.intervention_inputs_product input.selector-value')));
        },

        filterProducts() {
            const ids = this.retrieveProductsIds();
            productInputs().forEach((input) => this.filterProduct(input, ids));
        },

        filterProduct(input, ids) {
            const url = new URL(window.location.origin.concat(input.getAttribute('data-selector')));
            const selectedId = valueOf(selectorValueField(input));
            url.searchParams.set('scope[excluding_ids]', ids.filter((id) => id !== selectedId));
            input.setAttribute('data-selector', url.pathname.concat(url.search));
        },
    };

    // Spray volume of the master field copied to each product
    const sprayVolume = {
        primaryInput: ".master-spray-volume input[id$='measure_value_value']",
        replicaInput: "[data-intervention-field='spray-volume']",
        update(inputs, value, trigger = true) {
            inputs.forEach((input) => {
                input.value = value;
                if (trigger) dispatch(input, 'change');
            });
        },
    };

    on('input', sprayVolume.primaryInput, (_event, input) => sprayVolume.update([...document.querySelectorAll(sprayVolume.replicaInput)], input.value));

    on('cocoon:after-insert', '.nested-product-parameter', (event) => {
        const value = [...document.querySelectorAll(sprayVolume.replicaInput)].map((input) => input.value).filter((v) => v !== '')[0];
        sprayVolume.update(all(nestedItem(event), sprayVolume.replicaInput), value || '', false);
    });

    const changeProducts = () => productInputs().forEach((element) => dispatchSelector(element, 'selector:change'));

    // Update products infos on target remove
    on('cocoon:after-remove', '.nested-targets', changeProducts);

    on('cocoon:after-remove', '.nested-product-parameter', () => {
        changeProducts();
        productListManager.filterProducts();
        sprayingMap.refresh();
    });

    on('selector:created', ".nested-plant_medicine [data-selector-id='intervention_input_product_id']", (_event, input) => productListManager.filterProduct(input, productListManager.retrieveProductsIds()));

    // Re-trigger all filters on target change
    on('selector:change', "[data-selector-id='intervention_target_product_id']", (event) => {
        if (selectorDetail(event).wasInitializing) return;
        changeProducts();
    });

    on('selector:change', "[data-selector-id='intervention_input_usage_id']", (event, input) => {
        if (selectorDetail(event).wasInitializing) return;
        productsInfos.display();
        usageMainInfos.display(input, input.closest('.nested-plant_medicine'));
    });

    // Refresh usages, allowed mentions and badges on product update
    on('selector:change', "input[data-selector-id='intervention_input_product_id']", (event, input) => {
        if (selectorDetail(event).wasInitializing) return;
        productsInfos.display();
        const usageInput = one(input.closest('.nested-plant_medicine'), "[data-selector-id='intervention_input_usage_id']");
        if (input.value !== '' && usageInput) usageInput.disabled = false;
        productListManager.filterProducts();
    });

    // Update allowed doses on quantity change, and compute authorization badge again
    on('input change', "input[data-intervention-field='quantity-value']", (_event, input) => {
        productsInfos.display();
        usageDoseInfos.display(input, input.closest('.nested-plant_medicine'));
    });

    on('input change', "input[data-intervention-field='spray-volume']", (_event, input) => {
        productsInfos.display();
        const medicine = input.closest('.nested-plant_medicine');
        usageDoseInfos.display(one(medicine, "input[data-intervention-field='quantity-value']"), medicine);
    });

    on('input change', "input[data-intervention-field='working-zone-area-value']", () => {
        productsInfos.display();
        usageDoseInfos.displayAll();
    });

    on('selector:clear', "[data-selector-id='intervention_input_usage_id']", () => {
        document.querySelectorAll('.nested-plant_medicine').forEach((field) => usageMainInfos.displayAuthorizationDisclaimer(field, true));
        sprayingMap.refresh();
    });

    on('change intervention-field:value-updated', ".nested-fields.working-period input[type='hidden']", () => productsInfos.display());

    on('cocoon:after-remove', '.nested-working_periods', () => productsInfos.display());

    on('mapeditor:optional_data_loaded', '[data-map-editor]', () => sprayingMap.refresh());

    on('mapchange', '[data-map-editor]', () => productsInfos.display());
}
