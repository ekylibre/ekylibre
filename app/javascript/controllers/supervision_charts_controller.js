import { Controller } from '@hotwired/stimulus';
import * as echarts from 'echarts';
import 'echarts/theme/v5';

// Charts of a supervision (data-sync-chart: name, unit, series of [time,
// value]) drawn with ECharts, connected for the zoom and the tooltip; the
// hovered time is shown on the map (former backend/supervision.js)
let groupSequence = 0;

export default class extends Controller {
    connect() {
        groupSequence += 1;
        this.group = `supervision-${groupSequence}`;
        this.charts = [...this.element.querySelectorAll('*[data-sync-chart]')].map((element) => {
            const dataset = JSON.parse(element.dataset.syncChart);
            element.style.height = '250px';
            const chart = echarts.init(element, 'v5');
            chart.group = this.group;
            chart.setOption({
                grid: { left: 40, right: 20, top: 30, bottom: 50 },
                legend: { show: true, top: 0 },
                xAxis: { type: 'time', axisPointer: { show: true } },
                yAxis: { type: 'value' },
                dataZoom: [{ type: 'inside' }, { type: 'slider', height: 16, bottom: 8 }],
                tooltip: {
                    trigger: 'axis',
                    alwaysShowContent: true,
                    valueFormatter: (value) => `${value} ${dataset.unit}`,
                },
                series: dataset.series.map((serie) => ({ name: serie.name, type: 'line', smooth: serie.type === 'spline', showSymbol: false, data: serie.data, itemStyle: { color: serie.color } })),
            });
            chart.on('updateAxisPointer', (event) => {
                const axis = event.axesInfo && event.axesInfo[0];
                if (axis) this.showOnMap(axis.value);
            });
            return chart;
        });
        echarts.connect(this.group);
        this.resize = () => this.charts.forEach((chart) => chart.resize());
        window.addEventListener('resize', this.resize);
    }

    disconnect() {
        window.removeEventListener('resize', this.resize);
        echarts.disconnect(this.group);
        this.charts.forEach((chart) => chart.dispose());
    }

    // Crumb of the map at the nearest time of the first serie
    showOnMap(time) {
        const map = this.element.querySelector('#map .map, #map');
        if (!map) return;
        const times = this.charts.flatMap((chart) => (chart.getOption().series[0] || { data: [] }).data.map((point) => point[0]));
        if (!times.length) return;
        const nearest = times.reduce((best, value) => (Math.abs(value - time) < Math.abs(best - time) ? value : best));
        map.querySelectorAll('.crumb.hover').forEach((crumb) => crumb.classList.remove('hover'));
        const crumb = map.querySelector(`.crumb-t${nearest}`);
        if (crumb) crumb.classList.add('hover');
    }
}
