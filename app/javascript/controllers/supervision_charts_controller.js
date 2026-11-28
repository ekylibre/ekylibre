import { Controller } from '@hotwired/stimulus';
import { onJQueryEvents } from 'lib/jquery_events';

// Charts of a supervision (data-sync-chart), synchronized on zoom and on
// hover, the hovered point being shown on the map (former
// backend/supervision.js)
export default class extends Controller {
    connect() {
        const $ = window.jQuery;
        const { Highcharts } = window;
        const syncExtremes = function (event) {
            Highcharts.charts.forEach((chart) => {
                if (chart && chart !== this.chart && chart.xAxis[0].setExtremes) chart.xAxis[0].setExtremes(event.min, event.max);
            });
        };
        $(this.element).find('*[data-sync-chart]').each((_index, element) => {
            const dataset = $(element).data('sync-chart');
            $(element).highcharts({
                chart: { marginLeft: 40, spacingTop: 20, spacingBottom: 20, height: 250 },
                title: { text: null },
                credits: { enabled: false },
                legend: { enabled: true },
                xAxis: { type: 'datetime', crosshair: true, events: { setExtremes: syncExtremes } },
                yAxis: { title: { text: null } },
                tooltip: { pointFormat: `{point.y} ${dataset.unit}` },
                series: dataset.series,
            });
        });
        this.resize = setTimeout(() => $(window).trigger('resize'), 400);
        this.unbind = onJQueryEvents(this.element, 'mousemove touchmove', (event) => this.hover(event), '*[data-sync-chart]');
    }

    disconnect() {
        clearTimeout(this.resize);
        this.unbind();
    }

    hover(event) {
        const $ = window.jQuery;
        const master = $(event.currentTarget).highcharts();
        const masterSerie = master.hoverSeries != null ? master.hoverSeries : master.series[0];
        masterSerie.searchPoint(event, true);
        let point;
        window.Highcharts.charts.filter(Boolean).forEach((chart) => {
            const normalized = chart.pointer.normalize(event);
            const serie = chart.series.find((s) => s.name === masterSerie.name) || chart.hoverSeries || chart.series[0];
            point = serie.searchPoint(normalized, true);
            if (point) {
                if (serie.visible) {
                    point.onMouseOver();
                } else {
                    serie.onMouseOut();
                }
                chart.tooltip.refresh(point);
                chart.xAxis[0].drawCrosshair(normalized, point);
            }
        });
        if (point) {
            const map = $('#map .map');
            map.find('.crumb.hover').each((_index, crumb) => window.L.DomUtil.removeClass(crumb, 'hover'));
            window.L.DomUtil.addClass(map.find(`.crumb-t${point.x}`)[0], 'hover');
        }
    }
}
