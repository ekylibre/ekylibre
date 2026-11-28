import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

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
    const $ = window.jQuery;
    return options.map((option) => $('<option>').html(label(option)).attr('value', value(option)).attr('selected', selected(option)));
}

export default class extends Controller {
    connect() {
        const $ = window.jQuery;
        this.form = $(this.element).closest('form');
        const on = (events, selector, handler) => onJQueryEvents(this.element, events, handler, selector);
        this.unbinds = UNIT_LABELS.map(([block, select, unit]) => on('change keyup', `${block} ${select}`, (event) => {
            $(event.currentTarget).closest(block).find(unit).html($(event.currentTarget).find('option:selected').html());
        }));
        this.unbinds.push(
            on('cocoon:after-insert', '.plant-density-abacus #items-field', (event) => $(event.currentTarget).closest('.plant-density-abacus').find('select').trigger('change')),
            on('cocoon:after-insert', '.inspection-calibration-scale #natures-field', (event) => {
                $(event.currentTarget).closest('.inspection-calibration-scale').find('.activity_inspection_calibration_scales_size_unit_name select').trigger('change');
            }),
        );
        if ($('select#activity_family').val() === '') return;

        this.natureInput = this.form.find('#activity_reference_name').first();
        this.unbinds.push(
            onJQueryEvents(this.form, 'change', (event) => this.cycleChanged(event.target.value), "input[type=radio][name='activity[production_cycle]']"),
            onJQueryEvents(this.natureInput, 'selector:change selector:cleared', (_event, _selected, wasInitializing) => {
                this.form.find('.control-group.activity_production_nature:first').first().find('p.help-block').hide();
                if (!wasInitializing) this.natureChanged();
            }),
            onJQueryEvents(this.form, 'cocoon:after-insert', () => {
                this.setTechnicalInputsScope(this.natureInput.next().val());
                this.setTacticCampaign($('.period-selector .period').data('campaign-id'));
                $('.activity_tactics_Date').find('.date').val(this.tacticDate());
            }, '#tactics-field'),
            onJQueryEvents(this.form, 'change', () => this.updateTacticDate(), 'input#activity_production_started_on, #activity_production_started_on_year'),
        );
        this.bindCampaignSelector(document.querySelector('.period-selector'));
    }

    disconnect() {
        this.unbinds.forEach((unbind) => unbind());
    }

    flatpickr(id) {
        return this.form.find(`input#${id}`).get(0)._flatpickr;
    }

    cycleChanged(cycle) {
        if (cycle === 'annual') {
            this.resetPerennialInputs();
        } else {
            window.jQuery('select#activity_production_stopped_on_year').val(0).addClass('disabled');
        }
    }

    natureChanged() {
        const referenceName = this.natureInput.next().val();
        if (referenceName == null) {
            this.resetVarieties();
            this.form.find('.control-group.activity_production_nature:first').first().find('p.help-block').show();
            return;
        }
        this.setTechnicalInputsScope(referenceName);
        this.resetPerennialInputs();
        this.setProductionPeriod();
        this.setLifeDuration();
        new window.ekylibre.MasterProductionService().get(referenceName).then((nature) => {
            if (nature.started_on_year != null && nature.stopped_on_year != null && nature.started_on && nature.stopped_on) {
                this.setProductionPeriod(nature.started_on, nature.stopped_on, nature.started_on_year, nature.stopped_on_year);
            }
            if (nature.specie) {
                this.updateVarieties(nature.specie);
            } else {
                this.resetVarieties();
            }
            if (nature.cycle) {
                const radio = window.jQuery(`#activity_production_cycle_${nature.cycle}`);
                if (!radio.prop('checked')) radio.prop('checked', true).trigger('change');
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
        this.updateVarieties(window.jQuery('select#activity_cultivation_variety').data('family-cultivation-variety'));
    }

    updateVarieties(family) {
        new window.ekylibre.VarietyService().selection(family).then((varieties) => {
            if (varieties.length >= 1) {
                this.setSelectOptions('select#activity_cultivation_variety', optionsForSelect(varieties, { label: (e) => e.label, value: (e) => e.referenceName }));
            }
        });
    }

    setTechnicalInputsScope(referenceName) {
        const scope = `unroll?scope[of_production]=${referenceName}`;
        ['_technical_workflow_id', '_technical_sequence_id'].forEach((suffix) => {
            const input = this.form.find(`[id ^='activity_tactics_attributes'][id $='${suffix}']`);
            if (input.length > 0 && referenceName !== '') input.attr('data-selector', input.data('selector').replace(/unroll.*/, scope));
        });
    }

    resetPerennialInputs() {
        const $ = window.jQuery;
        $('input#activity_life_duration').val(null);
        $('select#activity_start_state_of_production_year').val(null);
        $('select#activity_production_stopped_on_year').removeClass('disabled');
    }

    setTacticCampaign(value) {
        const input = this.form.find("[id ^='activity_tactics_attributes'][id $='_campaign_id']");
        if (input.length > 0) input.val(value);
    }

    // Start of perennial productions in the current campaign
    tacticDate() {
        const $ = window.jQuery;
        if (!$('#activity_production_cycle_perennial').is(':checked')) return undefined;
        const startedOn = $('#activity_production_started_on').val();
        const startedOnYear = $('#activity_production_started_on_year').val();
        if (startedOn === '' || startedOnYear === '') return undefined;
        const campaignYear = document.querySelector('[data-campaign-id]').innerText;
        return (parseInt(campaignYear, 10) + parseInt(startedOnYear, 10)) + startedOn.slice(4);
    }

    updateTacticDate() {
        window.jQuery('.activity_tactics_Date').find('.date').get(0)._flatpickr.setDate(this.tacticDate());
    }

    setProductionPeriod(startedOn, stoppedOn, startedOnYear, stoppedOnYear) {
        const $ = window.jQuery;
        this.flatpickr('activity_production_started_on').setDate(startedOn);
        this.flatpickr('activity_production_stopped_on').setDate(stoppedOn);
        $('select#activity_production_started_on_year').val(startedOnYear);
        $('select#activity_production_stopped_on_year').val(stoppedOnYear);
    }

    setLifeDuration(value) {
        window.jQuery('input#activity_life_duration').val(value);
    }

    setSelectOptions(selector, options) {
        window.jQuery(selector).empty();
        if (options) window.jQuery(selector).append(options);
    }

    bindCampaignSelector(selector) {
        if (!selector) return;
        const current = selector.querySelector('.period');
        const change = (step) => () => {
            const year = parseInt(current.innerText, 10) + step;
            selector.querySelector('#campaign_name').value = year;
            current.innerText = year;
            new window.ekylibre.CampaignService().getByName(year).then((campaign) => {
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
