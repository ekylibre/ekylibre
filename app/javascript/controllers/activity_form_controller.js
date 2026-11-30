import { Controller } from '@hotwired/stimulus';
import { selectorDetail } from 'lib/selector';
import { data, dispatch, hide, on, show } from 'lib/dom';
import { MasterProductionService } from 'services/masterProductionService';
import { VarietyService } from 'services/varietyService';
import { CampaignService } from 'services/campaignService';

// Activity form: the production nature sets the period, cycle, varieties and
// start states, the campaign selector of the heading toolbar sets the campaign
// of the tactics, and units of abaci and calibration scales are displayed
// (former backend/activities/activity_form.js)
const DEFAULT_START_STATES = [
    { label: '', year: null, default: true },
    { label: 'N+1', year: 1, default: false },
    { label: 'N+2', year: 2, default: false },
    { label: 'N+3', year: 3, default: false },
    { label: 'N+4', year: 4, default: false },
    { label: 'N+5', year: 5, default: false },
];
const UNIT_LABELS = [
    ['.plant-density-abacus', '.activity_plant_density_abaci_seeding_density_unit select', '.seeding-density-unit'],
    ['.plant-density-abacus', '.activity_plant_density_abaci_sampling_length_unit select', '.sampling-length-unit'],
    ['.inspection-calibration-scale', '.activity_inspection_calibration_scales_size_unit_name select', '.scale-unit'],
];

function optionsForSelect(options, { label, value, selected = () => false }) {
    return options.map((item) => {
        const option = document.createElement('option');
        option.innerHTML = label(item);
        option.setAttribute('value', value(item));
        if (selected(item)) option.setAttribute('selected', 'selected');
        return option;
    });
}

const one = (selector) => document.querySelector(selector);

export default class extends Controller {
    connect() {
        this.form = this.element.closest('form');
        const bind = (events, selector, handler) => on(this.element, events, selector, handler);
        this.unbinds = UNIT_LABELS.map(([block, select, unit]) => bind('change keyup', `${block} ${select}`, (_event, field) => {
            const option = field.selectedOptions[0];
            field.closest(block).querySelectorAll(unit).forEach((label) => { label.innerHTML = option ? option.innerHTML : ''; });
        }));
        this.unbinds.push(
            bind('cocoon:after-insert', '.plant-density-abacus #items-field', (_event, field) => field.closest('.plant-density-abacus').querySelectorAll('select').forEach((select) => dispatch(select, 'change'))),
            bind('cocoon:after-insert', '.inspection-calibration-scale #natures-field', (_event, field) => {
                field.closest('.inspection-calibration-scale').querySelectorAll('.activity_inspection_calibration_scales_size_unit_name select').forEach((select) => dispatch(select, 'change'));
            }),
        );
        const family = one('select#activity_family');
        if (family && family.value === '') return;

        this.natureInput = this.form.querySelector('#activity_reference_name');
        this.unbinds.push(
            on(this.form, 'change', "input[type=radio][name='activity[production_cycle]']", (event) => this.cycleChanged(event.target.value)),
            on(this.natureInput, 'selector:change selector:cleared', (event) => {
                const { wasInitializing } = selectorDetail(event);
                this.natureHints().forEach((hint) => hide(hint));
                if (!wasInitializing) this.natureChanged();
            }),
            on(this.form, 'cocoon:after-insert', '#tactics-field', () => {
                this.setTechnicalInputsScope(this.natureReference());
                const period = one('.period-selector .period');
                this.setTacticCampaign(period ? period.dataset.campaignId : undefined);
                document.querySelectorAll('.activity_tactics_Date .date').forEach((date) => { date.value = this.tacticDate() ?? ''; });
            }),
            on(this.form, 'change', 'input#activity_production_started_on, #activity_production_started_on_year', () => this.updateTacticDate()),
        );
        this.bindCampaignSelector(document.querySelector('.period-selector'));
    }

    disconnect() {
        this.unbinds.forEach((unbind) => unbind());
    }

    natureReference() {
        const next = this.natureInput ? this.natureInput.nextElementSibling : null;
        return next ? next.value : undefined;
    }

    natureHints() {
        const group = this.form.querySelector('.field-group.activity_production_nature');
        return group ? [...group.querySelectorAll('p.form-text')] : [];
    }

    flatpickr(id) {
        return this.form.querySelector(`input#${id}`)._flatpickr;
    }

    cycleChanged(cycle) {
        if (cycle === 'annual') {
            this.resetPerennialInputs();
        } else {
            const year = one('select#activity_production_stopped_on_year');
            if (year) {
                year.value = 0;
                year.classList.add('disabled');
            }
        }
    }

    natureChanged() {
        const referenceName = this.natureReference();
        if (referenceName == null) {
            this.resetVarieties();
            this.natureHints().forEach((hint) => show(hint));
            return;
        }
        this.setTechnicalInputsScope(referenceName);
        this.resetPerennialInputs();
        this.setProductionPeriod();
        this.setLifeDuration();
        new MasterProductionService().get(referenceName).then((nature) => {
            if (nature.started_on_year != null && nature.stopped_on_year != null && nature.started_on && nature.stopped_on) {
                this.setProductionPeriod(nature.started_on, nature.stopped_on, nature.started_on_year, nature.stopped_on_year);
            }
            if (nature.specie) {
                this.updateVarieties(nature.specie);
            } else {
                this.resetVarieties();
            }
            if (nature.cycle) {
                const radio = one(`#activity_production_cycle_${nature.cycle}`);
                if (radio && !radio.checked) {
                    radio.checked = true;
                    dispatch(radio, 'change');
                }
            }
            const states = nature.start_states && nature.start_states.length > 0 ? nature.start_states : DEFAULT_START_STATES;
            this.setSelectOptions('select#activity_start_state_of_production_year', optionsForSelect(states, {
                label: (e) => e.label,
                value: (e) => e.year,
                selected: (e) => e.default,
            }));
            if (nature.cycle === 'perennial' && nature.life_duration) this.setLifeDuration(nature.life_duration);
        });
    }

    resetVarieties() {
        this.updateVarieties(data(one('select#activity_cultivation_variety'), 'familyCultivationVariety'));
    }

    updateVarieties(family) {
        new VarietyService().selection(family).then((varieties) => {
            if (varieties.length >= 1) {
                this.setSelectOptions('select#activity_cultivation_variety', optionsForSelect(varieties, { label: (e) => e.label, value: (e) => e.referenceName }));
            }
        });
    }

    setTechnicalInputsScope(referenceName) {
        const scope = `unroll?scope[of_production]=${referenceName}`;
        ['_technical_workflow_id', '_technical_sequence_id'].forEach((suffix) => {
            const inputs = [...this.form.querySelectorAll(`[id ^='activity_tactics_attributes'][id $='${suffix}']`)];
            if (inputs.length === 0 || referenceName === '') return;
            const url = inputs[0].getAttribute('data-selector').replace(/unroll.*/, scope);
            inputs.forEach((input) => input.setAttribute('data-selector', url));
        });
    }

    resetPerennialInputs() {
        const life = one('input#activity_life_duration');
        if (life) life.value = '';
        const start = one('select#activity_start_state_of_production_year');
        if (start) start.value = '';
        const year = one('select#activity_production_stopped_on_year');
        if (year) year.classList.remove('disabled');
    }

    setTacticCampaign(value) {
        this.form.querySelectorAll("[id ^='activity_tactics_attributes'][id $='_campaign_id']").forEach((input) => { input.value = value ?? ''; });
    }

    // Start of perennial productions in the current campaign
    tacticDate() {
        const perennial = one('#activity_production_cycle_perennial');
        if (!perennial || !perennial.checked) return undefined;
        const startedOn = (one('#activity_production_started_on') || {}).value;
        const startedOnYear = (one('#activity_production_started_on_year') || {}).value;
        if (!startedOn || startedOnYear === '' || startedOnYear === undefined) return undefined;
        const campaignYear = document.querySelector('[data-campaign-id]').innerText;
        return (parseInt(campaignYear, 10) + parseInt(startedOnYear, 10)) + startedOn.slice(4);
    }

    updateTacticDate() {
        const date = one('.activity_tactics_Date .date');
        if (date && date._flatpickr) date._flatpickr.setDate(this.tacticDate());
    }

    setProductionPeriod(startedOn, stoppedOn, startedOnYear, stoppedOnYear) {
        this.flatpickr('activity_production_started_on').setDate(startedOn);
        this.flatpickr('activity_production_stopped_on').setDate(stoppedOn);
        const startYear = one('select#activity_production_started_on_year');
        if (startYear) startYear.value = startedOnYear ?? '';
        const stopYear = one('select#activity_production_stopped_on_year');
        if (stopYear) stopYear.value = stoppedOnYear ?? '';
    }

    setLifeDuration(value) {
        const life = one('input#activity_life_duration');
        if (life) life.value = value ?? '';
    }

    setSelectOptions(selector, options) {
        document.querySelectorAll(selector).forEach((select) => {
            select.replaceChildren();
            if (options) select.append(...options.map((option) => option.cloneNode(true)));
        });
    }
    bindCampaignSelector(selector) {
        if (!selector) return;
        const current = selector.querySelector('.period');
        const change = (step) => () => {
            const year = parseInt(current.innerText, 10) + step;
            selector.querySelector('#campaign_name').value = year;
            current.innerText = year;
            new CampaignService().getByName(year).then((campaign) => {
                this.setTacticCampaign(campaign.id);
                current.dataset.campaignId = campaign.id;
            });
            this.updateTacticDate();
        };
        [['.btn-previous', -1], ['.btn-next', 1]].forEach(([button, step]) => {
            const element = selector.querySelector(button);
            const listener = change(step);
            element.addEventListener('click', listener);
            this.unbinds.push(() => element.removeEventListener('click', listener));
        });
    }
}
