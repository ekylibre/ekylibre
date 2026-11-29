import { Controller } from '@hotwired/stimulus';
import { createChart, disposeChart } from 'lib/echarts';

// Chart of the element (data-echarts, see ChartsHelper), resized with the
// window and when its cell is loaded (former chart/echarts.js)
export default class extends Controller {
    connect() {
        this.chart = createChart(this.element);
        this.resize = () => this.chart.resize();
        window.addEventListener('resize', this.resize);
        this.element.addEventListener('cell:load', this.resize);
    }

    disconnect() {
        window.removeEventListener('resize', this.resize);
        this.element.removeEventListener('cell:load', this.resize);
        disposeChart(this.element);
    }
}
