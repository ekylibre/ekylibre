import { Controller } from '@hotwired/stimulus';
import { createChart, disposeChart } from 'lib/echarts';

// Chart of the element (data-echarts, see ChartsHelper), resized with the
// window and when its cell is loaded (former chart/echarts.js)
export default class extends Controller {
    connect() {
        const $ = window.jQuery;
        this.chart = createChart(this.element);
        this.resize = () => this.chart.resize();
        $(window).on('resize', this.resize);
        $(this.element).on('cell:load', this.resize);
    }

    disconnect() {
        const $ = window.jQuery;
        $(window).off('resize', this.resize);
        $(this.element).off('cell:load', this.resize);
        disposeChart(this.element);
    }
}
