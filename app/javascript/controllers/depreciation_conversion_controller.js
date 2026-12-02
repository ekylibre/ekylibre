import { Controller } from '@hotwired/stimulus';

// Linear depreciation options of the fixed asset form: the percentage and the
// period (in years) are converted into each other when leaving one of them
// (former backend/fixed_assets.js)
const yearToPercent = (year) => Math.round((1 / year) * 100 * 10000) / 10000;
const percentToYear = (percent) => Math.round((1 / (percent / 100)) * 10000) / 10000;

export default class extends Controller {
    connect() {
        this.percentage = this.element.querySelector('#fixed_asset_depreciation_percentage');
        this.period = this.element.querySelector('#fixed_asset_depreciation_period');
        if (!this.percentage || !this.period) return;
        if (this.percentage.value) this.period.value = percentToYear(this.percentage.value);
    }

    fromPercentage(event) {
        if (event.target !== this.percentage) return;
        if (this.percentage.value == 0) this.percentage.value = 0.01;
        this.period.value = percentToYear(this.percentage.value);
    }

    fromPeriod(event) {
        if (event.target !== this.period) return;
        if (this.period.value == 0) this.period.value = 0.01;
        this.percentage.value = yearToPercent(this.period.value);
    }
}
