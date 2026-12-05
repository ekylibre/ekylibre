import { Controller } from '@hotwired/stimulus';

// Repayment period radio buttons of the loan form: the period is shown next
// to the durations, which are converted when the period changes (former
// backend/loans.js)
const FACTORS = { month: 1, trimester: 3, semester: 6, year: 12 };

export default class extends Controller {
    connect() {
        this.apply(this.checked());
    }

    select(event) {
        const input = event.target;
        if (input.name === 'loan[repayment_period]' && input.checked) this.apply(input);
    }

    checked() {
        return this.element.querySelector("label input[name='loan[repayment_period]']:checked");
    }

    apply(input) {
        if (!input) return;
        const form = input.closest('form');
        const label = input.closest('label');
        form.querySelectorAll('.input-group-text.period').forEach((period) => { period.innerHTML = label ? label.textContent : ''; });
        const period = this.lastPeriod;
        if (period != null && period !== input.value && FACTORS[period] && FACTORS[input.value]) {
            form.querySelectorAll("input[name='loan[repayment_duration]'], input[name='loan[shift_duration]']").forEach((duration) => {
                duration.value = (duration.value * FACTORS[period] / FACTORS[input.value]).toFixed(0);
            });
        }
        this.lastPeriod = input.value;
    }
}
