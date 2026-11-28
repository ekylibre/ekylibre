import { Controller } from '@hotwired/stimulus';

// Crop group form: the crops are land parcels or plants according to the
// target, which cannot change once crops are chosen, and chosen labels link to
// their edition (former backend/crop_groups/crop_groups_form.js)
const CROP_UNROLLS = 'input[id^="crop_group_items_attributes_"][id$="_crop_id"]';
const LABEL_UNROLLS = 'input[id^="crop_group_labellings_attributes_"][id$="_label_id"]';

export default class extends Controller {
    connect() {
        const $ = window.jQuery;
        this.targetInputs = this.element.querySelectorAll("input[type=radio][name='crop_group[target]']");
        this.updateRadioButtons();
        this.updateCrops();
        this.targetChanged = () => this.updateCrops();
        this.targetInputs.forEach((input) => input.addEventListener('change', this.targetChanged));
        this.unrollChanged = (event) => {
            if (event.target.matches(CROP_UNROLLS)) this.updateRadioButtons();
            if (event.target.matches(LABEL_UNROLLS)) {
                const link = event.detail.unroll.element.parent().siblings('a')[0];
                link.href = `/backend/labels/${event.detail.unroll.id}/edit`;
                link.style.display = 'inline-block';
            }
        };
        this.element.addEventListener('unroll:selector:change', this.unrollChanged);
        this.$crops = $(this.element.querySelector('.crop-group-item-fields'));
        this.$crops.on('cocoon:after-insert.crop-group-form', () => this.updateCrops());
        this.$crops.on('cocoon:after-remove.crop-group-form', () => this.updateRadioButtons());
    }

    disconnect() {
        this.targetInputs.forEach((input) => input.removeEventListener('change', this.targetChanged));
        this.element.removeEventListener('unroll:selector:change', this.unrollChanged);
        this.$crops.off('.crop-group-form');
    }

    get selectedTarget() {
        return [...this.targetInputs].find((input) => input.checked).value;
    }

    // The other target cannot be chosen once crops are selected
    updateRadioButtons() {
        const other = [...this.targetInputs].find((input) => !input.checked);
        const selected = [...this.element.querySelectorAll("input[name$='[crop_id]']")].filter((input) => input.value !== '').length;
        other.disabled = selected > 0;
    }

    updateCrops() {
        const target = this.selectedTarget;
        const type = window._.startCase(window._.camelCase(target)).replace(/ /g, '');
        this.element.querySelectorAll('input[id^="crop_group_items_attributes_"][id$="_crop_type"]').forEach((input) => { input.value = type; });
        this.element.querySelectorAll(CROP_UNROLLS).forEach((input) => { input.dataset.selector = `/backend/products/unroll?scope=${target}s`; });
    }
}
