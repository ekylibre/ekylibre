import { Controller } from '@hotwired/stimulus';
import { autoCalculate } from 'lib/calcul';

// Global controller (on the layout body): calculation results
// ([data-use][data-auto-calculate]) are recomputed every 300 ms (former
// calcul.js)
export default class extends Controller {
    connect() {
        autoCalculate();
        this.interval = window.setInterval(autoCalculate, 300);
    }

    disconnect() {
        window.clearInterval(this.interval);
    }
}
