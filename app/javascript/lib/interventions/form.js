// Intervention forms and lists: computation of the form through the server
// (data-intervention-updater), costs, working periods, harvest delay
// warnings, taskboard and duplication of interventions (former
// backend/interventions_base.js).
// Installed by the interventions controller: `on` binds document handlers
// (called with the event and the matched element) removed on disconnect,
// `onReady` runs once on the next turbo:load (the former ready event).
import { stopEvent } from 'lib/forms';
import { interventionForm, interventions } from 'lib/interventions/shared';
import { ajax } from 'services/ajax';
import { ProductService } from 'services/productService';
import { hasSelector, selectorDetail, selectorFor } from 'lib/selector';
import { mapEditorFor } from 'lib/map_editor';
import { PlantLandParcelSelector } from 'lib/plant_land_parcel_selector';
import { nestedItem } from 'lib/nested_fields';
import { numericalValue } from 'lib/calcul';
import { Modal } from 'lib/ekylibre_modal';
import { Taskboard } from 'lib/taskboard';
import { data, dispatch, hide, isVisible, serializeForm, show, toParams } from 'lib/dom';
import http, { turboStream } from 'lib/http';

const one = (root, selector) => (root ? root.querySelector(selector) : null);
const all = (root, selector) => (root ? [...root.querySelectorAll(selector)] : []);
const allIn = (roots, selector) => roots.flatMap((root) => all(root, selector));
const valueOf = (element) => (element ? element.value : undefined);
// Value of the selector value field of the closest .selector
const selectorValueOf = (element) => valueOf(one(element ? element.closest('.selector') : null, '.selector-value'));
const getUrl = (url, params) => `${url}${url.includes('?') ? '&' : '?'}${toParams(params)}`;
const html = (target) => http.get(target, { headers: { Accept: 'text/html, */*; q=0.01' } });

export function install({ on, onReady, behaveOnce }) {
    const PLANNED_REALISED_ACCEPTED_GAP = { intervention_doer: 1.2, intervention_tool: 1.2, intervention_input: 1.2 };
    const noSubmit = (event) => event.preventDefault();
    const { moment } = window;

    // Interventions enhance data input through context computation: when an
    // update is done, the server tells the impact on the other fields and on
    // the updater itself if necessary
    Object.assign(interventions, {
        updateProcedureLevelAttributes(_form, attributes) {
            Object.entries(attributes || {}).forEach(([name, properties]) => {
                if (!properties.display) return;
                document.querySelectorAll(`[data-intervention-parameter='${name}']`).forEach((parameter) => {
                    const container = parameter.parentElement && parameter.parentElement.matches('.nested-association') ? parameter.parentElement : null;
                    all(container, '.display-info').forEach((statusDisplay) => {
                        all(statusDisplay, ' .status').forEach((status) => status.setAttribute('data-display-status', properties.display));
                        show(statusDisplay);
                    });
                });
            });
        },

        handleComponents(form, attributes, prefix = '') {
            Object.entries(attributes || {}).forEach(([name, value]) => {
                const subprefix = prefix + name;
                if (/\w+_attributes$/.test(name)) {
                    Object.entries(value || {}).forEach(([id, attrs]) => interventions.handleComponents(form, attrs, `${subprefix}_${id}_`));
                    return;
                }
                const input = one(form, `#${prefix}component_id`);
                let unrollPath = input ? input.getAttribute('data-selector') : null;
                if (!unrollPath) return;
                let assemblyId = attributes.assembly_id;
                if (typeof assemblyId === 'undefined' || assemblyId === null) assemblyId = 'nil';
                const componentReg = /(unroll\?.*scope.*components_of_product[^=]*)=([^&]*)(&?.*)/;
                const oldAssemblyId = unrollPath.match(componentReg)[2];
                unrollPath = unrollPath.replace(componentReg, `$1=${assemblyId}$3`);
                input.setAttribute('data-selector', unrollPath);
                if (assemblyId.toString() !== oldAssemblyId.toString()) {
                    console.log('CLEAR');
                    input.value = '';
                }
            });
        },

        handleDynascope(form, attributes, prefix = '') {
            Object.entries(attributes || {}).forEach(([name, value]) => {
                const subprefix = prefix + name;
                if (/\w+_attributes$/.test(name)) {
                    Object.entries(value || {}).forEach(([id, attrs]) => interventions.handleDynascope(form, attrs, `${subprefix}_${id}_`));
                    return;
                }
                if (name !== 'attributes' || value == null) return;
                Object.entries(value).forEach(([k, v]) => {
                    const input = one(form, `#${prefix}${k}`);
                    let unrollPath = input ? input.getAttribute('data-selector') : null;
                    if (!unrollPath) return;
                    Object.entries(v.dynascope || {}).forEach(([scopeKey, scopeValue]) => {
                        const scopeReg = new RegExp(`(.*unroll\\\\?.*scope.*${scopeKey}[^=]*)=([^&]*)(&?.*)`);
                        unrollPath = unrollPath.replace(scopeReg, `$1=${encodeURIComponent(scopeValue)}$3`);
                    });
                    input.setAttribute('data-selector', unrollPath);
                });
            });
        },

        toggleHandlers(form, attributes, prefix = '') {
            Object.entries(attributes || {}).forEach(([name, value]) => {
                const subprefix = prefix + name;
                if (/\w+_attributes$/.test(name)) {
                    Object.entries(value || {}).forEach(([id, attrs]) => interventions.toggleHandlers(form, attrs, `${subprefix}_${id}_`));
                    return;
                }
                const select = one(form, `#${prefix}quantity_handler`);
                if (!select) console.warn(`Cannot find #${prefix}quantity_handler <select>`);
                const options = all(select, `option[value='${name}']`);
                if (!options.length) console.warn(`Cannot find option ${name} of #${prefix}quantity_handler <select>`);
                if (value) show(options); else hide(options);
            });
        },

        unserializeRecord(form, attributes, prefix = '', updaterId = null) {
            Object.entries(attributes || {}).forEach(([name, initialValue]) => {
                let value = initialValue;
                const subprefix = prefix + name;
                if (subprefix === updaterId) return; // Nothing to update
                if (/\w+_attributes$/.test(name)) {
                    interventions.unserializeList(form, value, `${subprefix}_`, updaterId);
                    return;
                }
                all(form, `#${subprefix}`).forEach((element) => {
                    if (Object.keys(attributes).includes('errors')) {
                        const nested = element.parentElement && element.parentElement.matches('.nested-fields') ? element.parentElement : null;
                        hide(all(nested, '.errors *'));
                        Object.entries(attributes.errors || {}).forEach(([error, message]) => {
                            if (typeof message !== 'undefined') show(all(nested, `.errors .${error}`));
                        });
                    }
                    const editor = mapEditorFor(element);
                    if (hasSelector(element)) {
                        const selector = selectorFor(element);
                        if (value !== selector.value()) {
                            if (value === null) {
                                console.log(`Clear #${subprefix}`);
                                selector.clear();
                            } else {
                                console.log(`Updates #${subprefix} with: `, value);
                                selector.value(value);
                            }
                        }
                    } else if (editor) {
                        value = JSON.parse(value);
                        if ((value.geometries != null && value.geometries.length > 0) || (value.coordinates != null && value.coordinates.length > 0)) {
                            editor.edit(value);
                            try { editor.view('edit'); } catch (_error) { /* no edit view */ }
                        }
                    } else if (element.matches('select')) {
                        const option = one(element, `option[value='${value === null ? '' : value}']`);
                        option.selected = true;
                    } else {
                        let update = true;
                        if (value === null && element.value === '') update = false;
                        if (typeof value === 'number') {
                            // When element doesn't have any value, numericalValue is 0
                            if (value === numericalValue(element) && numericalValue(element) !== 0) update = false;
                        } else if (value === element.value) {
                            update = false;
                        }
                        // Don't clobber user input from a stale compute response:
                        // - element is currently focused (user is typing)
                        // - response wants to blank a field the user has already filled
                        if (document.activeElement === element) update = false;
                        if ((value === null || value === '') && element.value != null && element.value !== '') update = false;
                        if (update) {
                            console.log(`Updates #${subprefix} with: `, value);
                            element.value = value;
                            if (element.classList.contains('flatpickr-input')) {
                                const displayed = element.nextElementSibling;
                                if (displayed && displayed.matches('input.flatpickr-input')) displayed.value = moment(value).format('DD-MM-YYYY HH:mm');
                            }
                            dispatch(element, 'intervention-field:value-updated');
                        }
                    }
                });
            });
        },

        unserializeList(form, list, prefix = '', updaterId) {
            Object.entries(list || {}).forEach(([id, attributes]) => interventions.unserializeRecord(form, attributes, `${prefix}${id}_`, updaterId));
        },

        updateAvailabilityInstant(newTime) {
            if (newTime === '') return;
            document.querySelectorAll('input.scoped-parameter').forEach((item) => {
                let scopeUri = decodeURI(item.getAttribute('data-selector'));
                const at = moment(newTime).format('YYYY-MM-DD HH:mm');
                if (/targets/.test(item.dataset.interventionUpdater)) {
                    const re = /(scope\[availables\]\[\]\[at\]=)(.*?)(&)(scope\[land_parcel_alive\]\[\]\[at\]=)(.*?)(&)/;
                    scopeUri = scopeUri.replace(re, `$1${at}$3$4${at}$6`);
                } else {
                    const re = /(scope\[availables\]\[\]\[at\]=)(.*?)(&)/;
                    scopeUri = scopeUri.replace(re, `$1${at}$3`);
                }
                item.setAttribute('data-selector', encodeURI(scopeUri));
            });
        },

        setWaiting(form, computing) {
            computing.state = 'waiting';
            form.addEventListener('submit', noSubmit);
            all(form, '.form-actions input[type="submit"]').forEach((button) => { button.disabled = true; });
        },

        setReady(form, computing) {
            computing.state = 'ready';
            form.removeEventListener('submit', noSubmit);
            all(form, '.form-actions input[type="submit"]').forEach((button) => { button.disabled = false; });
        },

        // Asks for a refresh of the values depending on the given updater
        refresh(updater, options = {}) {
            if (updater == null) {
                console.error('Missing updater');
                return false;
            }
            const updaterId = updater.dataset.interventionUpdater;
            if (updaterId == null) {
                console.warn('No updater id, so no refresh');
                return false;
            }
            const form = updater.closest('form');
            all(form, "input[name='updater']").forEach((input) => { input.value = updaterId; });
            const computing = one(form, '*[data-procedure]');
            if (!computing) {
                console.error('Cannot procedure element where compute URL is defined');
                return false;
            }
            if (computing.state === 'waiting') return undefined;
            interventions.setWaiting(form, computing);
            return http.request({ method: 'patch', url: computing.dataset.procedure, data: serializeForm(form) }).then(({ data: result }) => {
                console.group(`Unserialize intervention updated by ${updaterId}`);
                // Updates elements with new values
                interventions.toggleHandlers(form, result.handlers, 'intervention_');
                interventions.handleComponents(form, result.intervention, 'intervention_', result.updater_id);
                interventions.handleDynascope(form, result.intervention, 'intervention_', result.updater_id);
                interventions.unserializeRecord(form, result.intervention, 'intervention_', result.updater_id);
                interventions.updateProcedureLevelAttributes(form, result.procedure_states);
                interventions.setReady(form, computing);
                if (options.success != null) options.success.call(this, result);
                console.groupEnd();

                if (options.display_cost) {
                    const target = options.targetted_element;
                    const parentBlock = target.closest('.nested-product-parameter');
                    const quantity = valueOf(one(parentBlock, 'input[data-intervention-field="quantity-value"]'));
                    const unitName = valueOf(one(parentBlock, 'select[data-intervention-field="quantity-handler"]'));
                    interventionForm.displayCost(target, quantity, unitName);
                }

                const isUsingMap = !document.querySelector("[data-intervention-updater$='working_zone_area_value']");
                const isTargetProductUpdate = result.updater_id.includes('targets_attributes') && result.updater_id.includes('product_id');
                if (isUsingMap && isTargetProductUpdate) refreshQuantityWithDelay();
            }).catch(() => interventions.setReady(form, computing));
        },

        hideKujakuFilters(hideFilters) {
            const feathers = [...document.querySelectorAll('.feathers input[name*="nature"], .feathers input[name*="state"]')].map((input) => input.closest('.feather')).filter(Boolean);
            if (hideFilters) hide(feathers); else show(feathers);
        },

        showInterventionParticipationsModal() {
            return on('click', '.has-intervention-participations', (event) => {
                const target = event.target;
                const interventionId = valueOf(document.querySelector('input[name="intervention_id"]'));
                const productId = valueOf(one(target.closest('.nested-product-parameter'), '.selector .selector-value'));
                const existingParticipation = valueOf(document.querySelector(`.intervention-participation[data-product-id="${productId}"]`));
                const interventionStartedAt = valueOf(document.getElementById('intervention_working_periods_attributes_0_started_at'));

                const nestedParameters = target.closest('.nested-parameters');
                const doersParameters = nestedParameters ? [...nestedParameters.parentElement.children].filter((child) => child !== nestedParameters && child.matches('.nested-doers')) : [];
                const tractor = target.closest('.nested-tractor');
                const tractorsParameters = tractor && tractor.closest('.nested-tools') ? [tractor.closest('.nested-tools')] : [];
                const doersToolsParameters = [...document.querySelectorAll('.nested-parameters.nested-doers, .nested-parameters.nested-tools')];
                let interventionParticipations;
                if (doersParameters.length > 0) {
                    interventionParticipations = allIn(doersParameters, '.intervention-participation');
                } else if (tractorsParameters.length > 0) {
                    interventionParticipations = allIn(allIn(doersToolsParameters, '.nested-product-parameter.nested-driver, .nested-product-parameter.nested-tractor'), '.intervention-participation');
                } else {
                    interventionParticipations = allIn(allIn(doersToolsParameters, '.nested-product-parameter').filter((parameter) => !parameter.matches('.nested-tractor')), '.intervention-participation');
                }
                const newIntervention = document.getElementById('new_intervention');
                const params = toParams({
                    intervention_id: interventionId,
                    product_id: productId,
                    existing_participation: existingParticipation,
                    participations: interventionParticipations.map((participation) => participation.value),
                    intervention_started_at: interventionStartedAt,
                    auto_calcul_mode: valueOf(document.getElementById('intervention_auto_calculate_working_periods')),
                    intervention_form: newIntervention ? serializeForm(newIntervention).toString() : '',
                });
                http.post('/backend/intervention_participations/participations_modal', params, { headers: { Accept: 'text/html, */*; q=0.01' } }).then(({ data: content }) => {
                    const modal = new Modal('#working_times');
                    modal.removeModalContent();
                    modal.appendContent(content);
                    modal.show();
                });
            });
        },

        addLazyLoading(taskboard, params) {
            let loadContent = false;
            let currentPage = 1;
            const taskHeight = 60;
            const halfTaskList = 12;
            const core = document.getElementById('core');
            if (!core) return;
            core.addEventListener('scroll', () => {
                if (loadContent || core.scrollTop <= currentPage * halfTaskList * taskHeight) return;
                currentPage += 1;
                params.page = currentPage;
                loadContent = true;
                const compare = document.getElementById('compare-planned-and-realised');
                const comparePlannedRealised = compare && compare.hasAttribute('checked') ? true : undefined;
                turboStream(getUrl('/backend/interventions/change_page', { interventions_taskboard: params, compare_planned_realised: comparePlannedRealised })).then(() => {
                    loadContent = false;
                    taskboard.addTaskClickEvent();
                });
            });
        },

        generateItemsArrayFromId(input) {
            const interventionField = document.getElementById('intervention_id');
            const interventionId = interventionField && interventionField.value.length > 0 ? interventionField.value : undefined;
            const purchaseId = valueOf(one(input.parentElement, '.selector-value'));
            const arrays = [...document.querySelectorAll('.purchase-items-array')];
            arrays.forEach((array) => array.replaceChildren());
            if (!selectorFor(input).value()) return;
            const header = "<li class='header-line'><span class='header-name'>Article</span><span class='header-quantity'>Quantité</span><span class='header-conditioning-unit'></span><span class='header-unit-pretax-amount'>PU HT</span><span class='header-amount'>Prix total</span></li>";
            arrays.forEach((array) => array.insertAdjacentHTML('beforeend', header));
            http.get('/backend/interventions/purchase_order_items', { params: { purchase_order_id: purchaseId, intervention_id: interventionId } }).then(({ data: result }) => {
                result.items.forEach((item, index) => {
                    const name = (attribute) => `intervention[receptions_attributes][0][items_attributes][${-index}][${attribute}]`;
                    const line = [];
                    if (interventionId != null && item.is_reception) line.push(`<span class='item-id'><input name='${name('id')}' value='${item.id}' type='hidden'></input></span>`);
                    line.push(`<span class='item-name'><input name='${name('variant_id')}' value='${item.variant_id}' type='hidden'></input>${item.name}</span>`);
                    line.push(`<span class='item-quantity'><input type='number' class='input-quantity' name='${name('conditioning_quantity')}' value ='${item.quantity}'></input></span>`);
                    line.push(`<span class='item-conditioning-unit'><input name='${name('conditioning_unit_id')}' value='${item.conditioning_unit_id}' type='hidden'></input>${item.conditioning_unit_name}</span>`);
                    line.push(`<span class='item-unit-pretax-amount'>${item.unit_pretax_amount}</span>`);
                    line.push(`<span class='item-amount'>${item.unit_pretax_amount * item.quantity}</span>`);
                    line.push(`<span class='item-role'><input name='${name('role')}' value='${item.role}' type='hidden'></input></span>`);
                    line.push(`<span class='item-purchase-order-item-id'><input name='${name('purchase_order_item_id')}' value='${item.purchase_order_item}' type='hidden'></input></span>`);
                    arrays.forEach((array) => array.insertAdjacentHTML('beforeend', `<li class='item-line'>${line.join('')}</li>`));
                    if (document.querySelector('.cant-be-update')) allIn(arrays, '.item-line input').forEach((field) => { field.disabled = true; });
                });
            });
        },

        updateTotalAmount(input) {
            const line = input.closest('li.item-line');
            const totalAmount = parseFloat(input.value) * parseFloat((one(line, '.item-unit-pretax-amount') || {}).textContent);
            all(line, '.item-amount').forEach((amount) => { amount.innerHTML = totalAmount.toFixed(2); });
        },

        isPurchaseOrderSelectorEnabled(input) {
            const fields = input.closest('.fieldset-fields');
            all(fields, '.reception-purchase').forEach((purchase) => { purchase.disabled = input.value.length === 0; });
            if (document.querySelector('.cant-be-update')) all(fields, 'input').forEach((field) => { field.disabled = true; });
        },
    });

    // Triggers

    const refreshUpdaters = (success) => document.querySelectorAll('#working-periods *[data-intervention-updater]').forEach((updater) => interventions.refresh(updater, success ? { success } : {}));

    on('cocoon:after-insert', () => {
        document.querySelectorAll('input[data-map-editor]').forEach((input) => mapEditorFor(input));
        refreshUpdaters(() => {
            const startedAt = document.querySelector('.nested-fields.working-period:first-child input.intervention-started-at');
            interventions.updateAvailabilityInstant(valueOf(startedAt));
        });
    });

    on('cocoon:after-remove', () => refreshUpdaters());

    on('mapchange', '*[data-intervention-updater]', (_event, updater) => interventions.refresh(updater));

    onReady(() => {
        // The first updater is enough: the returned values were all the same
        // (except for a very specific case avoided this way)
        const updater = document.querySelector('*[data-intervention-updater]');
        if (updater) interventions.refresh(updater);
        // Stopped_at is not automaticaly updated to started_at + 1 hour if stopped_at is manually updated
        interventionForm.setupStoppedAtInputBehaviour();
    });

    const refreshWithCost = (event, updater) => interventions.refresh(updater, { display_cost: true, targetted_element: event.target });

    on('selector:change', '*[data-intervention-updater]', (event, updater) => {
        if (selectorDetail(event).wasInitializing) return;
        refreshWithCost(event, updater);
    });

    on('keyup', 'input[data-selector]', (_event, input) => interventions.refresh(input));

    on('keyup change', 'input[data-intervention-updater]:not([data-selector], .flatpickr-input)', refreshWithCost);

    on('keyup change', 'select[data-intervention-updater]', refreshWithCost);

    // Tools with an hour counter get their readings
    const showHourCounter = (event) => {
        const toolId = selectorValueOf(event.target);
        http.get(`/backend/products/indicators/${toolId}/variable_indicators`).then(({ data: indicators }) => {
            if (indicators.is_hour_counter === false) return;
            const block = one(event.target.closest('.nested-product-parameter'), '.tool-nested-readings');
            if (!block || block.classList.contains('visible')) return;
            block.classList.remove('hidden');
            block.classList.add('visible');
            if (all(block, '.links').some(isVisible)) all(block, '.add-reading').forEach((link) => link.click());
        });
    };
    on('selector:change', '.intervention_group_parameters_targets_product .selector-search', showHourCounter);
    on('selector:change', '.intervention_tools_product .selector-search', showHourCounter);

    on('selector:change', 'input[data-selector-id="intervention_doer_product_id"], input[data-selector-id="intervention_tool_product_id"]', (event) => {
        const blockElement = event.target.closest('.nested-fields');
        const participation = one(blockElement, '.intervention-participation');
        if (participation) {
            const newProductId = selectorValueOf(event.target);
            const jsonParticipation = JSON.parse(participation.value);
            jsonParticipation.product_id = newProductId;
            participation.value = JSON.stringify(jsonParticipation);
            participation.setAttribute('data-product-id', newProductId);
        }
        if (!one(blockElement, '.has-intervention-participations')) {
            blockElement.insertAdjacentHTML('beforeend', `<div class="has-intervention-participations picto ${participation ? 'picto-timer' : 'picto-timer-off'}"></div>`);
        }
    });

    on('selector:change', 'input[data-generate-items]', (_event, input) => interventions.generateItemsArrayFromId(input));

    on('keyup change', 'input.input-quantity', (_event, input) => interventions.updateTotalAmount(input));

    on('selector:change change', 'input.reception-supplier', (_event, input) => interventions.isPurchaseOrderSelectorEnabled(input));

    behaveOnce('.reception-supplier', function markRequired() {
        const receptions = this.closest('.nested-receptions');
        const label = one(receptions, '.form-label');
        if (!label) return;
        label.classList.add('required');
        label.insertAdjacentHTML('afterbegin', "<abbr title='Obligatoire'>*</abbr>");
    });

    const removeHarvestInProgressErrors = (root) => all(root, '.harvest-in-progress-error').forEach((error) => error.remove());

    on('change', '.nested-parameters .nested-cultivation .land-parcel-plant-selector', (event) => {
        const block = event.target.closest('.nested-cultivation');
        const unrollElement = one(block, '.intervention_targets_product .selector-search');
        const unrollValue = one(block, '.intervention_targets_product .selector-value');
        if (unrollValue && unrollValue.value !== '') unrollValue.value = '';
        removeHarvestInProgressErrors(block);
        new PlantLandParcelSelector().changeUnrollUrl(event, unrollElement);
    });

    on('selector:change', '.nested-parameters .nested-cultivation .intervention_targets_product .selector-search', (event) => {
        const block = event.target.closest('.nested-cultivation');
        const landParcelPlantSelector = one(block, '.land-parcel-plant-selector');
        const productId = selectorValueOf(event.target);
        removeHarvestInProgressErrors(block);
        interventionForm.checkPlantLandParcelSelector(productId, landParcelPlantSelector);
        interventionForm.checkHarvestInProgress(event, productId, landParcelPlantSelector);
    });

    on('keyup change dp.change', '.nested-fields.working-period input[data-intervention-updater]', (event) => {
        const block = document.querySelector('.nested-product-parameter.nested-cultivation')
            || document.querySelector('.nested-product-parameter.nested-plant')
            || document.querySelector('.nested-product-parameter.nested-land_parcel');
        const productId = valueOf(one(block, '.selector .selector-value'));
        if (!block || productId === '') return;
        const landParcelPlantSelector = one(block, '.nested-product_parameter .land-parcel-plant-selector');
        removeHarvestInProgressErrors(one(block, '.intervention_targets_product .field-controls'));
        interventionForm.checkHarvestInProgress(event, productId, landParcelPlantSelector, block);
    });

    on('selector:change', '.nested-parameters .nested-plant .intervention_targets_product .selector-search', (event) => {
        const block = event.target.closest('.nested-product_parameter');
        const landParcelPlantSelector = one(block, '.land-parcel-plant-selector');
        const productId = selectorValueOf(event.target);
        removeHarvestInProgressErrors(block);
        interventionForm.checkPlantLandParcelSelector(productId, landParcelPlantSelector);
        interventionForm.checkHarvestInProgress(event, productId, landParcelPlantSelector);
    });

    on('selector:change', '[data-selector-id=intervention_target_product_id]', (event, input) => {
        if (selectorDetail(event).wasInitializing) return;
        const productId = valueOf(input.nextElementSibling);
        const workingZoneAreaInput = one(input.closest('.nested-targets'), "[class$='targets_working_zone_area'] input");
        if (!workingZoneAreaInput) return;
        interventionForm.setWorkingZoneArea(productId, workingZoneAreaInput);
    });

    on('change', '#compare-planned-and-realised', (event) => {
        http.request({ method: 'patch', url: '/backend/preferences/compare_planned_and_realised', data: new URLSearchParams({ value: event.target.checked }) })
            .then(() => window.location.reload());
    });

    on('click', '.calendar-img', (event) => {
        const taskData = event.target.closest('.task-data');
        if (taskData && taskData.className.includes('no-request')) return;
        const intervention = data(event.target.closest('.task'), 'intervention');
        turboStream('/backend/interventions/compare_realised_with_planned', { params: { intervention_id: intervention.id } });
    });

    on('shown.bs.modal', '#compare-planned-with-realised', () => document.querySelectorAll('.details').forEach((details) => {
        const productId = details.dataset.productId;
        const type = details.dataset.type;
        const matching = (scope) => [...document.querySelectorAll(`${scope}.details[data-product-id='${productId}'][data-type='${type}']`)];
        if (matching('').length === 1) {
            all(details, 'h4').forEach((title) => title.classList.add('warning'));
            return;
        }
        const quantityName = type === 'InterventionInput' ? 'quantityPopulation' : 'duration';
        const total = (elements) => elements.reduce((sum, element) => sum + parseFloat(element.dataset[quantityName]), 0);
        const planned = total(matching('.planned '));
        const realised = total(matching('.realised '));
        const gap = PLANNED_REALISED_ACCEPTED_GAP[window._.snakeCase(type)];
        if (planned / gap >= realised || planned * gap <= realised) {
            allIn(matching(''), '.quantity').forEach((quantity) => quantity.classList.add('warning'));
        }
    }));

    Object.assign(interventionForm, {
        displayCost(target, _quantity, unitName) {
            const quantity = valueOf(one(target.closest('.nested-fields'), 'input[data-intervention-handler="quantity"]'));
            const parameter = target.closest('.nested-product-parameter');
            const productId = valueOf(one(parameter, '.selector .selector-value'));
            const intervention = {
                quantity,
                intervention_id: valueOf(document.querySelector('input[name="intervention_id"]')),
                product_id: productId,
                existing_participation: valueOf(document.querySelector(`.intervention-participation[data-product-id="${productId}"]`)),
                intervention_started_at: valueOf(document.getElementById('intervention_working_periods_attributes_0_started_at')),
                intervention_stopped_at: valueOf(document.getElementById('intervention_working_periods_attributes_0_stopped_at')),
            };
            if (unitName) intervention.unit_name = unitName;
            if (Object.values(intervention).every((value) => value === undefined)) return undefined;
            return http.get(getUrl('/backend/interventions/costs/parameter_cost', { intervention })).then(({ data: cost }) => {
                if (cost.human_amount.nature && cost.human_amount.nature === 'failed') return;
                if (one(parameter, '.product-parameter-cost')) {
                    all(parameter, '.product-parameter-cost-value').forEach((value) => { value.textContent = cost.human_amount; });
                } else {
                    all(parameter, '.intervention_inputs_quantity').forEach((quantityField) => quantityField.insertAdjacentHTML('beforeend', `<div class="product-parameter-cost form-text"><span class="product-parameter-cost-label">Coût : </span><span class="product-parameter-cost-value">${cost.human_amount}</span></div>`));
                }
            });
        },

        checkPlantLandParcelSelector(productId, landParcelPlantSelector) {
            return http.get(`/backend/products/search_products/${productId}/datas`).then(({ data: product }) => {
                const radio = one(landParcelPlantSelector, product.type === 'LandParcel' ? '.land-parcel-radio-button' : '.plant-radio-button');
                if (radio) radio.checked = true;
            });
        },

        checkHarvestInProgress(event, productId, landParcelPlantSelector, nestedCultivationBlock = null) {
            const interventionNature = valueOf(document.querySelector('.intervention_nature input[type="hidden"]'));
            const landParcelRadio = one(landParcelPlantSelector, '.land-parcel-radio-button');
            if (valueOf(document.getElementById('is_harvesting')) === 'true' || (landParcelRadio && landParcelRadio.checked) || interventionNature === 'request') return undefined;
            const interventionStartedAt = valueOf(document.querySelector('.intervention-started-at'));
            return http.get(`/backend/products/interventions/${productId}/has_harvesting`, { params: { intervention_started_at: interventionStartedAt } }).then(({ data: result }) => {
                const block = nestedCultivationBlock || event.target.closest('.nested-product-parameter');
                const unrollBlock = one(block, '.intervention_targets_product .field-controls');
                removeHarvestInProgressErrors(unrollBlock);
                if (!result.has_harvesting || !unrollBlock) return;
                const unrollElement = one(block, '.intervention_targets_product .selector-search');
                unrollBlock.insertAdjacentHTML('beforeend', `<span class='invalid-feedback harvest-in-progress-error'>${unrollElement ? unrollElement.getAttribute('data-harvest-in-progress-error-message') : ''}</span>`);
            });
        },

        setupStoppedAtInputBehaviour() {
            const startedAtInput = document.querySelector('#intervention_working_periods_attributes_0_started_at');
            if (!startedAtInput) return;
            const fp = startedAtInput._flatpickr;
            const hiddenInput = document.getElementById('intervention_working_periods_attributes_0_stopped_at');
            let autoUpdateStoppedAt = '';
            fp.set('onOpen', (selectedDates) => {
                autoUpdateStoppedAt = moment(hiddenInput.value).diff(moment(selectedDates[0]), 'seconds') === 3600;
            });
            fp.set('onValueUpdate', (selectedDates) => {
                if (autoUpdateStoppedAt) {
                    const newDate = moment(selectedDates[0]);
                    hiddenInput.value = moment(newDate).add(1, 'hours').format('Y-MM-DD H:mm');
                    const displayedInput = hiddenInput.nextElementSibling;
                    if (displayedInput && displayedInput.matches('.flatpickr-input')) displayedInput.value = moment(newDate).add(1, 'hours').format('DD-MM-Y H:mm');
                }
                interventions.updateAvailabilityInstant(startedAtInput.value);
            });
        },

        setWorkingZoneArea(productId, workingZoneAreaInput) {
            return http.get(`/backend/products/${productId}.json`).then(({ data: product }) => {
                const workingZoneAreaValue = product.netSurfaceAreaInHectare;
                if (!workingZoneAreaValue) return;
                workingZoneAreaInput.value = workingZoneAreaValue;
                dispatch(workingZoneAreaInput, 'input');
            });
        },
    });

    // Taskboard of the interventions list: header actions on the selected
    // tasks, task details in a modal
    class InterventionsTaskboard {
        constructor() {
            this.taskboard = new Taskboard('#interventions', true);
            this.taskboardModal = new Modal('#taskboard-modal');
        }

        initTaskboard() {
            this.addHeaderActionsEvent();
            this.addEditIconClickEvent();
            this.addDeleteIconClickEvent();
            this.addTaskClickEvent();
        }

        getTaskboard() {
            return this.taskboard;
        }

        addHeaderActionsEvent() {
            this.taskboard.addSelectTaskEvent((event) => {
                const field = event.target;
                const header = this.taskboard.getHeaderByIndex(this.taskboard.getColumnIndex(field));
                if (this.taskboard.getCheckedSelectFieldsCount(field) === 0) {
                    this.taskboard.hiddenHeaderIcons(header);
                } else {
                    this.taskboard.displayHeaderIcons(header);
                }
            });
        }

        addEditIconClickEvent() {
            allIn(this.taskboard.getHeaderActions(), '.edit-tasks').forEach((icon) => icon.addEventListener('click', (event) => {
                const ids = this.selectedInterventionsIds(event.target);
                html(getUrl('/backend/interventions/modal', { interventions_ids: ids })).then(({ data: content }) => this.displayModalWithContent(content));
            }));
        }

        addDeleteIconClickEvent() {
            document.querySelectorAll('.delete-tasks').forEach((icon) => icon.addEventListener('click', (event) => {
                stopEvent(event);
                // eslint-disable-next-line no-alert
                if (!window.confirm(event.target.getAttribute('data-confirm'))) return;
                const columnSelector = event.target;
                const ids = this.selectedInterventionsIds(columnSelector);
                const tasksWithAttribute = this.taskboard.getColumnTasksFilledDataAttribute(columnSelector, 'data-request-intervention-id');
                let displayDeleteModal = tasksWithAttribute.length > 0;
                tasksWithAttribute.forEach((task) => {
                    const value = task.getAttribute('data-request-intervention-id');
                    if (this.taskboard.getColumnTasksByDataAttributeValue(columnSelector, 'data-request-intervention-id', value).length > 1) displayDeleteModal = false;
                });
                if (displayDeleteModal) {
                    html(getUrl('/backend/interventions/modal', { modal_type: 'delete', interventions_ids: ids })).then(({ data: content }) => this.displayModalWithContent(content));
                } else {
                    this.removeInterventions(columnSelector, ids);
                }
            }));
        }

        removeInterventions(columnSelector, ids) {
            const params = toParams({ intervention: { interventions_ids: JSON.stringify(ids), state: 'rejected' } });
            return http.post('/backend/interventions/change_state', params).then(() => {
                ids.forEach((id) => document.querySelectorAll(`#interventions-list tr[id*="${id}"]`).forEach((row) => row.remove()));
                this.taskboard.getSelectedTasksByColumnSelector(columnSelector).forEach((task) => task.remove());
                const header = columnSelector.closest('.taskboard-header');
                const titleElement = one(header, '.title');
                if (!titleElement) return;
                const columnTitle = titleElement.textContent;
                const begin = columnTitle.indexOf('(') + 1;
                const count = parseInt(columnTitle.slice(begin, -1), 10) - ids.length;
                titleElement.textContent = `${columnTitle.slice(0, begin)}${count})`;
                if (count === 0) all(columnSelector.closest('.taskboard-column'), '.tasks').forEach((tasks) => tasks.remove());
            });
        }

        selectedInterventionsIds(columnSelector) {
            return this.taskboard.getSelectedTasksByColumnSelector(columnSelector).map((task) => JSON.parse(task.getAttribute('data-intervention')).id);
        }

        addTaskClickEvent() {
            this.taskboard.addTaskClickEvent((event) => {
                const element = event.target;
                if (element.matches('input[type="checkbox"]') || element.getAttribute('class') === 'calendar-img') return;
                const intervention = JSON.parse(element.closest('.task').getAttribute('data-intervention'));
                html(getUrl('/backend/interventions/modal', { intervention_id: intervention.id })).then(({ data: content }) => {
                    this.displayModalWithContent(content);
                    all(this.taskboardModal.getElement(), '.dropup a').forEach((link) => link.addEventListener('click', () => {
                        const dropdown = link.closest('.dropup');
                        dropdown.classList.remove('open');
                        all(dropdown, '.dropdown-toggle').forEach((button) => {
                            button.textContent = button.getAttribute('data-disable-with');
                            button.setAttribute('disabled', 'disabled');
                        });
                    }));
                });
            });
        }

        displayModalWithContent(content) {
            this.taskboardModal.removeModalContent();
            this.taskboardModal.appendContent(content);
            this.taskboardModal.show();
        }
    }

    onReady(() => {
        if (document.querySelector('.new_intervention, .edit_intervention')) interventions.showInterventionParticipationsModal();

        if (document.querySelector('.edit_intervention')) {
            document.querySelectorAll('.nested-association.nested-inputs .nested-product-parameter').forEach((parameter) => {
                const cost = one(parameter, '.product-parameter-cost');
                const target = one(parameter, '.intervention_inputs_quantity');
                if (cost && target) target.append(cost);
            });
        }

        const kujakuForm = one(document.querySelector('.kujaku'), 'form');
        if (document.querySelector('.taskboard') && document.querySelector('.kujaku')) {
            const taskboard = new InterventionsTaskboard();
            taskboard.initTaskboard();
            const params = {};
            decodeURIComponent(kujakuForm ? serializeForm(kujakuForm).toString() : '').split('&').forEach((pair) => {
                const [name, value] = pair.split('=');
                params[name] = value;
            });
            interventions.addLazyLoading(taskboard, params);
        }
    });

    // Duplication of interventions
    const appendButtons = (container, params) => http.get(getUrl('/backend/interventions/generate_buttons', params), { headers: { Accept: 'text/html, */*; q=0.01' } });

    onReady(() => {
        // TODO: Refacto this to not be coupled so tight to URL
        if (window.location.pathname.includes('/backend/interventions/')) {
            const path = window.location.pathname;
            const intervention = path.substring(path.lastIndexOf('/') + 1);
            appendButtons(null, { interventions: [intervention] }).then(({ data: buttons }) => {
                if (buttons !== null && buttons !== '') document.querySelectorAll('.main-toolbar').forEach((toolbar) => toolbar.insertAdjacentHTML('beforeend', buttons));
            });
        }

        on('change', '#interventions-list .list-selector', (event) => {
            event.stopImmediatePropagation();
            const ids = [...document.querySelectorAll('.list-data input:checked')].map((input) => input.value);
            document.querySelectorAll('.duplicate-intervention').forEach((button) => button.remove());
            appendButtons(null, { interventions: ids }).then(({ data: buttons }) => {
                document.querySelectorAll('.main-toolbar').forEach((toolbar) => toolbar.insertAdjacentHTML('beforeend', buttons ?? ''));
            });
        });

        on('change', '.requests #check_nature', (event) => {
            event.stopImmediatePropagation();
            const ids = [...document.querySelectorAll('.requests .tasks input:checked')].map((input) => data(input.closest('.task'), 'intervention').id);
            document.querySelectorAll('.requests .duplicate-intervention').forEach((button) => button.remove());
            http.get(getUrl('/backend/interventions/generate_buttons', { interventions: ids, icon_btn: true }), { headers: { Accept: 'text/html, */*; q=0.01' } }).then(({ data: result }) => {
                if (result === null || result === '') return;
                document.querySelectorAll('.requests .edit-tasks').forEach((edit) => edit.insertAdjacentHTML('afterend', `<i class='picto picto-plus duplicate-intervention' title='${result.translation}'></i>`));
                document.querySelectorAll('.duplicate-intervention').forEach((button) => { button.dataset.interventions = JSON.stringify(ids); });
            });
        });

        const taskboardModal = document.getElementById('taskboard-modal');
        if (taskboardModal) {
            taskboardModal.addEventListener('show.bs.modal', (event) => {
                event.stopImmediatePropagation();
                const body = one(taskboardModal, '.modal-body');
                const intervention = body ? data(body, 'interventionId') : undefined;
                appendButtons(null, { interventions: [intervention] }).then(({ data: buttons }) => {
                    if (buttons === null || buttons === '') return;
                    all(taskboardModal, '.duplicate-intervention').forEach((button) => button.remove());
                    all(taskboardModal, '.modal-footer').forEach((footer) => footer.insertAdjacentHTML('beforeend', buttons));
                });
            });
        }

        on('click', '.duplicate-intervention', (event, button) => {
            event.stopImmediatePropagation();
            http.get(getUrl('/backend/interventions/duplicate_interventions', { interventions: data(button, 'interventions') }), { headers: { Accept: 'text/html, */*; q=0.01' } }).then(({ data: content }) => {
                new Modal(document.getElementById('taskboard-modal') ? '#taskboard-modal' : '#create-intervention-modal').hide();
                document.getElementById('wrap').insertAdjacentHTML('afterend', content);
                new Modal('#duplicate-modal').show();
            });
        });

        on('click', '#duplicate-modal #validate-duplication', (event, button) => {
            event.stopImmediatePropagation();
            let duplicateModal = new Modal('#duplicate-modal');
            const form = [...document.querySelectorAll('.edit_intervention')].find(isVisible);
            const params = toParams({
                intervention: data(button, 'intervention'),
                interventions: data(button, 'interventions'),
                date: valueOf(document.querySelector('#duplicate-modal #duplicate_date')),
                form: form ? serializeForm(form).toString() : '',
            });
            http.post('/backend/interventions/create_duplicate_intervention', params, { headers: { Accept: 'text/html, */*; q=0.01' } }).then(({ data: result }) => {
                if (result === null || result === '') {
                    duplicateModal.hide();
                    window.location.reload();
                } else if (typeof result === 'object' && result.errors !== undefined) {
                    document.querySelectorAll('#duplicate-modal .modal-header').forEach((header) => header.insertAdjacentHTML('beforeend', `<div class='errors'>${result.errors}</div>`));
                } else {
                    duplicateModal.hide();
                    const modal = document.getElementById('duplicate-modal');
                    if (modal) modal.remove();
                    document.getElementById('wrap').insertAdjacentHTML('afterend', result);
                    duplicateModal = new Modal('#duplicate-modal');
                    duplicateModal.show();
                }
            });
        });

        on('change intervention-field:value-updated', '.nested-fields.working-period input', () => updateHarvestDelayWarnings());

        on('selector:change', '.nested-targets .intervention_targets_product', (event) => {
            if (selectorDetail(event).wasInitializing) return;
            updateHarvestDelayWarnings();
        });

        on('cocoon:after-remove', '.nested-working_periods', () => updateHarvestDelayWarnings());
    });

    // Harvest and re-entry delay warnings
    const filterFor = (action) => (result) => result.targets.map((target) => ({ ...target, action }));

    const queryDelayWarningsForPeriod = (period, parcelSelectors) => {
        const date = moment(one(period, "input[id*='started_at']").value).toISOString();
        const dateEnd = moment(one(period, "input[id*='stopped_at']").value).toISOString();
        const parcels = parcelSelectors
            .map((selector) => one(selector, '.selector input:first-child'))
            .map((input) => (input && selectorFor(input) ? selectorFor(input).value() : null))
            .filter((id) => id !== null);
        if (parcels.length === 0) return Promise.resolve([]);
        const params = { date, date_end: dateEnd, targets: parcels };
        const interventionId = valueOf(document.getElementById('intervention_id'));
        if (interventionId !== '') params.ignore_intervention = interventionId;
        let promise = ajax.json({ url: `/backend/interventions/validate_reentry_delay?${toParams(params)}` }).then(filterFor('reentry'));
        if (data(document.getElementById('updater'), 'procedureComputing') === 'harvesting') {
            const harvest = ajax.json({ url: `/backend/interventions/validate_harvest_delay?${toParams(params)}` }).then(filterFor('harvest'));
            promise = Promise.all([promise, harvest]).then(([reentry, harvestDelays]) => harvestDelays.map((target) => (target.possible ? reentry.filter((element) => element.id === target.id)[0] : target)));
        }
        return promise;
    };

    const removeHarvestWarnings = (parcelSelectors) => allIn(parcelSelectors, '.field-controls .harvest-warning').forEach((warning) => warning.remove());

    const displayWarningMessages = (warnings) => warnings.forEach((warning) => {
        const date = moment(warning.date).format('DD-MM-YYYY HH:mm');
        const message = window.I18n.translate(`front-end.intervention.nature.${warning.action}`);
        document.querySelectorAll(`.selector-value[value='${warning.id}']`).forEach((value) => {
            const controls = value.closest('.field-controls');
            if (controls) controls.insertAdjacentHTML('beforeend', `<div class='harvest-warning'><i class='picto picto-clear'></i> <span>${message} ${date}</span></div>`);
        });
        const shown = document.querySelectorAll('.harvest-warning');
        if (shown.length === 1 && warning.action === 'reentry' && moment.duration(warning.period_duration).asHours() === 8) {
            shown[0].insertAdjacentHTML('beforeend', `<span>${window.I18n.translate('front-end.intervention.nature.add_two_hours')}</span>`);
        }
    });

    const updateHarvestDelayWarnings = window._.debounce(() => {
        const parcelSelectors = [...document.querySelectorAll('.nested-targets .intervention_targets_product')];
        const promises = [...document.querySelectorAll('.nested-fields.working-period')].map((period) => queryDelayWarningsForPeriod(period, parcelSelectors));
        return Promise.all(promises).then((values) => {
            removeHarvestWarnings(parcelSelectors);
            values.forEach((problems) => displayWarningMessages(problems.filter((target) => target.possible === false)));
        });
    }, 400);

    // Settings of the parameters are named with their position
    on('cocoon:after-insert', '#parameter-settings', (event, settings) => {
        const inserted = nestedItem(event);
        const nameInput = one(inserted, '[name$="[name]"]');
        if (!nameInput) return;
        const builtCount = all(settings, '.parameter-setting').length;
        nameInput.value = nameInput.value.replace(/[0-9]*$/, builtCount);
    });

    // Sprayers: link to their edition and readings
    const productService = new ProductService();
    const sprayerForm = {
        selectors: {
            toolInput: '.intervention_tools_product [data-selector]',
            editSprayerLink: '#edit-product',
            configureProductDiv: '#configure-product',
            reloadSprayerLink: '#configure-product i',
        },

        setReadings(nestedField, readings) {
            const regex = /\[([^\][]+)\]$/;
            Object.values(readings || {}).forEach((reading) => {
                allIn(all(nestedField, `.${reading.indicator_name}`), 'input').forEach((input) => {
                    const name = regex.exec(input.name)[1];
                    input.setAttribute('value', input.disabled === true ? reading.measure_value_unit_symbol : reading[name]);
                });
            });
        },

        updateReadingInputs(nestedField, id) {
            return productService.get(id).then((product) => sprayerForm.setReadings(nestedField, product.readings));
        },

        onSelectorChange(input, id) {
            const nestedField = input.closest('.nested-fields');
            all(nestedField, sprayerForm.selectors.editSprayerLink).forEach((link) => link.setAttribute('href', link.getAttribute('href').replace(/[0-9]*(?=\/edit)/, id)));
            all(nestedField, sprayerForm.selectors.configureProductDiv).forEach((div) => { div.style.display = 'inline-block'; });
            return this.updateReadingInputs(nestedField, id);
        },
    };

    on('selector:change', sprayerForm.selectors.toolInput, (event, input) => {
        if (selectorDetail(event).wasInitializing) return;
        sprayerForm.onSelectorChange(input, valueOf(input.nextElementSibling));
    });

    on('click', sprayerForm.selectors.reloadSprayerLink, (_event, link) => {
        const nestedField = link.closest('.nested-fields');
        const tool = one(nestedField, sprayerForm.selectors.toolInput);
        sprayerForm.updateReadingInputs(nestedField, valueOf(tool ? tool.nextElementSibling : null));
    });

    // Quantities are computed again when the target changes, each one a
    // second after the previous one (simultaneous refreshes are dropped)
    const refreshQuantityWithDelay = () => document.querySelectorAll("*[data-intervention-updater$='quantity_value']").forEach((updater, index) => {
        window._.debounce(() => interventions.refresh(updater), 1000 * (1 + index * 2))();
    });
    on('mapchange', "[data-intervention-updater$='working_zone']", refreshQuantityWithDelay);
    on('input', "[data-intervention-updater$='working_zone_area_value']", refreshQuantityWithDelay);
}
