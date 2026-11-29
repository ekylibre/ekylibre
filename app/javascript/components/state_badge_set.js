// Sets of state classes (<base>--<state>) of the elements of a selector
import { elements } from 'lib/dom';

export class StateSet {
    constructor(selector, base) {
        this.elements = elements(selector);
        this.base = base;
    }

    setState(state) {
        const pattern = new RegExp(`^${this.base}--(.*)$`);
        this.elements.forEach((element) => {
            [...element.classList].filter((name) => pattern.test(name)).forEach((name) => element.classList.remove(name));
            if (state) element.classList.add(`${this.base}--${state}`);
        });
    }
}

export class StateBadgeSet extends StateSet {
    constructor(selector) {
        super(selector, 'state-badge-set');
    }
}
