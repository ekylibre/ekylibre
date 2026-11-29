// Selector of the land parcel or the plant of an intervention target (former
// utils/unroll/plant-land-parcel-selector.js): the unroll URL of the selector
// gets the expression and the scope of the chosen kind
import { dispatchSelector, selectorFor } from 'lib/selector';
import { elements } from 'lib/dom';

const ACTIVITY_PRODUCTION_PARAM_NAME = 'of_activity_production';
const WITH_ID_PARAM_NAME = 'with_id';
const PLANT_VALUE = 'plant';
const LAND_PARCEL_VALUE = 'land_parcel';
const PLANT_UNROLL_VALUE = 'is+plant+and+has+indicator+shape';
const LAND_PARCEL_UNROLL_VALUE = 'is+land_parcel+and+has+indicator+shape';

function unrollPathWithScope(unrollPath, paramName, paramValue) {
    return `${unrollPath.split(paramName)[0]}${paramName}=${paramValue}$3`;
}

export class PlantLandParcelSelector {
    changeUnrollUrl(event, unrollElement, supportId = null, activityProduction = null) {
        const element = elements(unrollElement)[0];
        if (!element) return;
        const selectedValue = event.target.value;
        const unrollExpression = selectedValue === LAND_PARCEL_VALUE ? LAND_PARCEL_UNROLL_VALUE : PLANT_UNROLL_VALUE;
        const unrollPath = element.getAttribute('data-selector').replace(/(unroll\?.*scope.*of_expression[^=]*)=([^&]*)(&?.*)/, `$1=${unrollExpression}$3`);
        if (selectedValue === LAND_PARCEL_VALUE) {
            const scoped = unrollPath.includes(ACTIVITY_PRODUCTION_PARAM_NAME);
            element.setAttribute('data-selector', scoped ? unrollPathWithScope(unrollPath, ACTIVITY_PRODUCTION_PARAM_NAME, supportId) : unrollPath);
            selectorFor(element).value(supportId);
        } else if (selectedValue === PLANT_VALUE) {
            const scoped = unrollPath.includes(WITH_ID_PARAM_NAME);
            element.setAttribute('data-selector', scoped ? unrollPathWithScope(unrollPath, WITH_ID_PARAM_NAME, activityProduction) : unrollPath);
            element.value = '';
            const selector = element.closest('.selector');
            if (selector) selector.querySelectorAll('.selector-value').forEach((input) => { input.value = ''; });
        }
        dispatchSelector(element, 'selector:set');
    }
}
