import { Controller } from '@hotwired/stimulus';

// Global controller (on the layout body): calculation results
// ([data-use][data-auto-calculate]) are recomputed every 300 ms (former
// calcul.js)
export default class extends Controller {
    connect() {
        window.calcul.autoCalculate();
        this.interval = window.setInterval(() => window.calcul.autoCalculate(), 300);
    }

    disconnect() {
        window.clearInterval(this.interval);
    }
}
