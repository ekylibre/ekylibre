// Working times of the doers and tools of an intervention form (#working_times
// modal) (former backend/intervention_participations.js).
// Installed by the interventions controller: `on` binds document handlers
// (called with the event and the matched element) removed on disconnect.
import { interventionForm, participations } from 'lib/interventions/shared';
import { hideModal } from 'lib/ekylibre_modal';
import { I18n } from 'services/i18n';
import moment from 'moment';

const one = (root, selector) => (root ? root.querySelector(selector) : null);
const valueOf = (selector) => (document.querySelector(selector) || {}).value;

export function install({ on }) {

    on('shown.bs.modal', '#working_times', (event) => {
        const first = one(event.target, '.participations .participation');
        if (first) participations.changeWorkingPeriod(first);
    });

    on('click', '#working_times .clear-period', (event) => {
        const participation = event.target.closest('.participation');
        const next = participation.nextElementSibling;
        if (next && !next.classList.contains('participation')) next.remove();
        const nextParticipation = participations.nextParticipation(event.target);
        participation.remove();
        if (nextParticipation) participations.changeWorkingPeriod(nextParticipation);
    });

    on('click', '#working_times .actions .action', (event, action) => {
        event.preventDefault();
        const buttonText = action.textContent.trim();
        const periodNature = action.getAttribute('data-nature-period');
        const hidden = valueOf('#intervention_tool') === 'true' ? 'hidden' : '';
        const line = document.createElement('div');
        line.className = 'participation';
        line.innerHTML = `<input type="hidden" name="working_period_nature" data-is-nature-hidden-field="true">
<input type="hidden" name="working_period_started_at" data-is-hours-hidden-field="true">
<input type="hidden" name="working_period_stopped_at" data-is-minutes-hidden-field="true">
<div class="participation-icon"><div class="picto picto-timelapse"></div></div>
<div class="participation-form">
<div class="participation-field"><input type="text" name="working_period_hours" class="participation-input" data-is-hours-field="true"><span class="participation-field-label">H</span></div>
<div class="participation-field"><input type="text" name="working_period_minutes" class="participation-input" data-is-minutes-field="true"><span class="participation-field-label">Min</span></div>
</div>
<div class="participation-result"><div class="results ${hidden}"><span class="previous-working-date"></span><span> &#8594; </span><span class="next-working-date"></span></div></div>
<div class="clear-period"><i class="picto picto-clear"></i></div>`;
        line.querySelector('[data-is-nature-hidden-field]').value = periodNature;
        line.querySelector('.participation-icon').append(buttonText);
        document.querySelectorAll('#working_times .participations').forEach((list) => list.append(line));
    });

    on('click', '#validParticipationsForm', (event) => {
        const participation = {
            id: valueOf('#intervention_participation_id'),
            intervention_id: valueOf('#intervention_participation_intervention_id'),
            product_id: valueOf('#intervention_participation_product_id'),
            state: 'done',
        };
        const workingPeriods = [];
        let hasOneFullParticipation = false;
        document.querySelectorAll('.participation').forEach((line) => {
            const field = (name) => (one(line, `input[name="${name}"]`) || {}).value;
            const nature = field('working_period_nature');
            if (nature === 'pause') return;
            const period = { id: field('working_period_id'), nature, started_at: field('working_period_started_at'), stopped_at: field('working_period_stopped_at') };
            if (period.started_at !== '' && period.stopped_at !== '') hasOneFullParticipation = true;
            workingPeriods.push(period);
        });
        participation.working_periods_attributes = workingPeriods;
        const json = JSON.stringify(participation);
        const productFields = [...document.querySelectorAll(`.nested-fields .selector .selector-value[value="${participation.product_id}"]`)];
        const count = document.querySelectorAll('input[type="hidden"].intervention-participation').length;
        const existing = document.querySelectorAll(`.intervention-participation[data-product-id="${participation.product_id}"]`);
        if (existing.length > 0) {
            existing.forEach((input) => { input.value = json; });
        } else {
            productFields.forEach((field) => {
                const nested = field.closest('.nested-fields');
                if (!nested) return;
                const input = document.createElement('input');
                input.type = 'hidden';
                input.className = 'intervention-participation';
                input.name = `intervention[participations_attributes][${count}]`;
                input.value = json;
                input.setAttribute('data-product-id', participation.product_id);
                nested.append(input);
            });
        }
        productFields.forEach((field) => {
            const pictos = field.closest('.nested-fields') ? field.closest('.nested-fields').querySelectorAll('.picto-timer-off') : [];
            if (hasOneFullParticipation && pictos.length === 1) pictos[0].classList.replace('picto-timer-off', 'picto-timer');
        });
        hideModal('#working_times');
        interventionForm.displayCost(event.target);
    });

    on('keyup', '#working_times .participations input[type="text"]', (event) => {
        if (document.querySelector('#working_times #intervention_tool')) participations.changeCalculMode(false);
        participations.changeWorkingPeriod(event.target);
    });

    on('click', '#participation_auto_calculate_equipments', (event) => participations.changeCalculMode(event.target.checked));

    Object.assign(participations, {
        changeCalculMode(value) {
            const mode = document.getElementById('intervention_auto_calculate_working_periods');
            if (mode) mode.value = value;
        },

        changeWorkingPeriod(element) {
            const dateFormat = I18n.ext.datetimeFormat.fullJsFormat();
            const participation = element.classList.contains('participation') ? element : element.closest('.participation');
            if (!participation) return;
            const hours = (one(participation, "input[data-is-hours-field='true']") || {}).value;
            const minutes = (one(participation, "input[data-is-minutes-field='true']") || {}).value;
            let previousStartedAt;
            let newDate;
            if (this.firstParticipation(participation)) {
                previousStartedAt = new Date(valueOf('#intervention_started_at'));
                newDate = this.calculNewDate(previousStartedAt.getTime(), hours, minutes);
            } else {
                const previous = this.previousParticipation(element);
                previousStartedAt = moment((one(previous, '.next-working-date') || {}).textContent, dateFormat).toDate();
                newDate = this.calculNewDate(previousStartedAt, hours, minutes);
            }
            const formattedPreviousStartDate = moment(previousStartedAt).format(dateFormat);
            const formattedStoppedDate = moment(newDate).format(dateFormat);
            participation.querySelectorAll('.previous-working-date').forEach((date) => { date.textContent = formattedPreviousStartDate; });
            participation.querySelectorAll('.next-working-date').forEach((date) => { date.textContent = formattedStoppedDate; });
            participation.querySelectorAll('input[data-is-hours-hidden-field="true"]').forEach((input) => { input.value = formattedPreviousStartDate; });
            participation.querySelectorAll('input[data-is-minutes-hidden-field="true"]').forEach((input) => { input.value = formattedStoppedDate; });
            if (!this.lastParticipation(element)) this.changeWorkingPeriod(this.nextParticipation(element));
        },

        calculNewDate(startDate, hours, minutes) {
            return moment(startDate).add(hours, 'hours').add(minutes, 'minutes');
        },

        // Participations may be separated by another element (a pause line)
        previousParticipation(element) {
            const previous = element.closest('.participation').previousElementSibling;
            if (previous && previous.classList.contains('participation')) return previous;
            return previous ? previous.previousElementSibling : null;
        },

        nextParticipation(element) {
            const next = element.closest('.participation').nextElementSibling;
            if (next && next.classList.contains('participation')) return next;
            return next ? next.nextElementSibling : null;
        },

        firstParticipation(element) {
            const previous = element.previousElementSibling;
            return !!previous && previous.classList.contains('participations-header');
        },

        lastParticipation(element) {
            return !this.nextParticipation(element);
        },
    });

    return true;
}
