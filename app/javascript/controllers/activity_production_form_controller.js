import { Controller } from '@hotwired/stimulus';
import { onPageLoad } from 'lib/page_load';
import { selectorFor } from 'lib/selector';
import http from 'lib/http';
import { mapEditorFor } from 'lib/map_editor';
import _ from 'lodash';
import { MasterProductionService } from 'services/masterProductionService';
import { CultivableZoneService } from 'services/cultivableZoneService';

// Activity production form: the support shape follows the cultivable zone,
// the usage follows the production nature, the period follows the campaign,
// and the support name is previewed from its naming format (former
// backend/activity_production_form.js)
const NAMING_FORMAT_URL = '/backend/naming_format_land_parcels/build.json';

export default class extends Controller {
    connect() {
        this.listeners = [];
        const on = (element, event, handler) => {
            if (!element) return;
            element.addEventListener(event, handler);
            this.listeners.push(() => element.removeEventListener(event, handler));
        };
        const unlessInitializing = (handler) => (event) => {
            if (!event.detail.wasInitializing) handler(event);
        };
        const zone = this.element.querySelector('#activity_production_cultivable_zone_id');
        const nature = this.element.querySelector('#activity_production_reference_name');
        const campaign = this.element.querySelector('#activity_production_campaign_id');
        on(zone, 'unroll:selector:change', unlessInitializing(() => this.editOnMap(selectorFor(zone).value())));
        on(nature, 'unroll:selector:change', unlessInitializing(() => this.setUsage(nature.nextElementSibling.value)));
        on(campaign, 'unroll:selector:change', unlessInitializing(() => this.updatePeriod(parseInt(campaign.value, 10))));

        this.preview = this.element.querySelector('[data-support-name-preview]');
        if (this.preview) {
            this.customName = this.element.querySelector('#activity_production_custom_name');
            this.namingParams = JSON.parse(this.preview.dataset.supportNamePreview).activity_production;
            const update = () => this.updatePreview();
            const debounced = _.debounce(update, 1000);
            on(this.customName, 'keyup', () => this.showLoader());
            on(this.customName, 'keyup', debounced);
            on(this.element.querySelector('input#activity_production_cultivable_zone_id'), 'unroll:selector:change', () => {
                this.showLoader();
                update();
            });
            on(window, 'focus', update);
            // Once the selectors are set up (value inputs)
            this.listeners.push(onPageLoad(update));
        }
    }

    disconnect() {
        this.listeners.forEach((remove) => remove());
    }

    setUsage(referenceName) {
        new MasterProductionService().get(referenceName).then((production) => {
            if (production.usage !== undefined) this.element.querySelector('#activity_production_usage').value = production.usage;
        });
    }

    // Dates keep their day and month, their year is relative to the campaign
    updatePeriod(harvestYear) {
        const startedOn = this.element.querySelector('#activity_production_started_on')._flatpickr;
        const stoppedOn = this.element.querySelector('#activity_production_stopped_on')._flatpickr;
        [[startedOn, 'startedOnYearRelative'], [stoppedOn, 'stoppedOnYearRelative']].forEach(([picker, relative]) => {
            if (picker.input.value === '') return;
            const date = new Date(picker.input.value);
            date.setFullYear(harvestYear + parseInt(startedOn.input.dataset[relative], 10));
            picker.setDate(date);
        });
    }

    editOnMap(zoneId) {
        const editor = mapEditorFor(this.element.querySelector('#activity_production_support_shape'));
        new CultivableZoneService().get(zoneId).then((zone) => editor && editor.edit(zone.shape, true));
    }

    showLoader() {
        this.preview.classList.remove('loading-error');
        this.preview.classList.add('spinner', 'active');
        this.preview.textContent = '';
    }

    params() {
        let seasonId = '';
        if (this.element.querySelector('#activity_production_season') !== null) {
            seasonId = this.element.querySelector('input[id^=activity_production_season_id]:checked').value || '';
        }
        return {
            ...this.namingParams,
            cultivable_zone_id: this.element.querySelector('input#activity_production_cultivable_zone_id + input').value,
            season_id: seasonId,
            free_field: this.customName.value,
        };
    }

    updatePreview() {
        http.get(NAMING_FORMAT_URL, { params: this.params() }).then(({ data }) => {
            this.preview.classList.remove('spinner', 'active');
            this.preview.textContent = data.name;
            this.setFreeFieldVisibility(data.has_free_field);
        }).catch(() => _.delay(() => this.preview.classList.add('loading-error'), 1000));
    }

    setFreeFieldVisibility(visible) {
        const display = visible ? 'inline-block' : 'none';
        this.customName.disabled = !visible;
        this.customName.previousElementSibling.style.display = display;
        this.customName.style.display = display;
        this.customName.closest('.field-controls').querySelector('.form-text').style.display = visible ? 'none' : 'inline-block';
    }
}
