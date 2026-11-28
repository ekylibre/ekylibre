// Setup of Highcharts (supervision charts), former chart/highcharts.js

// Tooltips and crosshairs stay displayed when the pointer leaves a chart
// (synchronized charts of supervisions)
window.Highcharts.Pointer.prototype.reset = function reset() {};

window.Highcharts.setOptions({ lang: window.I18n.t('front-end.highcharts') });
