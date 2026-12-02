// Apache ECharts charts (former chart/echarts.js): ChartsHelper emits
// ECharts-shaped JSON in the data-echarts attribute of the element, with an
// optional __drilldown key carrying Highcharts-style drilldown series, wired
// as click handlers and setOption swaps. Charts are created by the echart
// controller; echartFor(selector) (also ekylibre.echartFor, for plugins) returns
// the chart of the first matching element.
/* eslint-disable */
import { data, elements, extend } from 'lib/dom';
import * as echarts from 'echarts';
// Look of ECharts 5 (colors, legend at the top…): ECharts 6 changed the default theme
import 'echarts/theme/v5';
import { I18n } from 'services/i18n';


const instances = new WeakMap();

const DEFAULT_TEXT_STYLE = {
  fontFamily: "\"Open Sans\", \"Droid Sans\", \"Liberation Sans\", Helvetica, sans-serif",
  fontSize: 13
};

const DEFAULT_DECIMALS = 2;

// Format a number with `decimals` digits after the decimal mark.
// French-style separators (space for thousands, comma for decimals)
// match the rest of the Ekylibre UI. Non-numbers pass through as-is.
const formatNumber = function(value, decimals) {
  if (decimals == null) { decimals = DEFAULT_DECIMALS; }
  if ((typeof value !== "number") || !isFinite(value)) { return value; }
  const sign = value < 0 ? "-" : "";
  const abs = Math.abs(value).toFixed(decimals);
  const [intPart, decPart] = Array.from(abs.split("."));
  const intFmt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  if (decPart != null) { return `${sign}${intFmt},${decPart}`; } else { return `${sign}${intFmt}`; }
};

// Walk the options tree and turn strings shaped like "function(...) { ... }"
// into real functions. JSON cannot carry callables, so the Ruby helper
// serialises them as strings (e.g. bubble's symbolSize) and we revive
// them here.
const reviveFunctions = function(node) {
  let v;
  if (node == null) { return node; }
  if ((typeof node === "string") && /^\s*function\s*\(/.test(node)) {
    try {
      return new Function(`return (${node})`)();
    } catch (error) {
      return node;
    }
  }
  if (Array.isArray(node)) {
    for (let i = 0; i < node.length; i++) {
      v = node[i];
      node[i] = reviveFunctions(v);
    }
    return node;
  }
  if (typeof node === "object") {
    for (var k of Object.keys(node || {})) {
      v = node[k];
      node[k] = reviveFunctions(v);
    }
    return node;
  }
  return node;
};

// Substitute Highcharts/ECharts placeholders in a template string
// using formatted values. Supports {c}, {b}, {a} — the placeholders
// the Ruby helper produces via convert_point_format.
const substituteTemplate = function(tpl, params) {
  const p = Array.isArray(params) ? params[0] : params;
  if (p == null) { return tpl; }
  const {
    value
  } = p;
  const name = p.name || "";
  const seriesName = p.seriesName || "";
  const formattedValue = formatNumber(value, DEFAULT_DECIMALS);
  return tpl
    .replace(/\{c\}/g, formattedValue)
    .replace(/\{b\}/g, name)
    .replace(/\{a\}/g, seriesName);
};

// Build a tooltip/label callback from a template string. This wrapper
// is needed because ECharts' tooltip.valueFormatter is ignored when a
// tooltip.formatter (even a string template) is set — values would
// otherwise be substituted raw, with 8-decimal floats.
const buildTemplateFormatter = tpl => params => substituteTemplate(tpl, params);

// Add a small toolbox in the top-right corner of every chart, with a
// single feature: save-as-image (PNG). Mirrors the Highcharts "export
// menu" affordance users had before. Callers can opt out or extend
// by setting their own `toolbox` option.
const applyDefaultToolbox = function(opts) {
  if (opts.toolbox != null) { return; }
  let label = "Télécharger l'image";
  try {
    if (I18n?.t != null) {
      label = I18n.t("front-end.echarts.save_as_image") || label;
    }
  } catch (error) {}
  opts.toolbox = {
    show: true,
    right: 10,
    top: 6,
    itemSize: 14,
    itemGap: 8,
    feature: {
      saveAsImage: {
        show: true,
        title: label,
        name: "chart",
        pixelRatio: 2,
        backgroundColor: "#ffffff"
      }
    }
  };
};

// Series whose name starts with "__" are considered internal helpers
// (e.g. waterfall connector lines). They must render on the chart but
// never appear in the legend.
const hideInternalSeriesFromLegend = function(opts) {
  if (!Array.isArray(opts.series)) { return; }
  const visible = opts.series
    .filter(s => (s?.name != null) && !/^__/.test(s.name))
    .map(s => s.name);
  if (opts.legend) {
    if (!opts.legend.data) { opts.legend.data = visible; }
  }
};

// Apply sensible default formatters so charts don't render raw
// 8-decimal floating point garbage. When the caller supplies a string
// template via tooltip.formatter / series.label.formatter, we wrap it
// in a callback that does substitution AND number formatting.
const applyDefaultFormatters = function(opts) {
  if (!opts.tooltip) { opts.tooltip = { show: true }; }
  const fmt = opts.tooltip.formatter;
  if (typeof fmt === "string") {
    opts.tooltip.formatter = buildTemplateFormatter(fmt);
  } else if ((fmt == null) && (opts.tooltip.valueFormatter == null)) {
    opts.tooltip.valueFormatter = value => formatNumber(value, DEFAULT_DECIMALS);
  }

  // yAxis is the value axis in most cases; xAxis carries values only
  // when the chart is a bar chart (we don't try to detect that here —
  // the helper sets sane axis types). Format integers (no decimals) on
  // axis ticks to keep them readable on dense plots.
  for (var axisKey of ["yAxis", "xAxis"]) {
    var axes = opts[axisKey];
    if (!axes) { continue; }
    if (!Array.isArray(axes)) { axes = [axes]; }
    for (var ax of Array.from(axes)) {
      if (!ax || (ax.type !== "value")) { continue; }
      if (!ax.axisLabel) { ax.axisLabel = {}; }
      if (!ax.axisLabel.formatter) { ax.axisLabel.formatter = value => formatNumber(value, 0); }
    }
  }

  if (Array.isArray(opts.series)) {
    for (var s of Array.from(opts.series)) {
      if (!s?.label?.show) { continue; }
      var lf = s.label.formatter;
      if (typeof lf === "string") {
        s.label.formatter = buildTemplateFormatter(lf);
      } else if ((lf == null)) {
        s.label.formatter = function(params) {
          const v = (params != null) && "value" in params ? params.value : params;
          return formatNumber(v, DEFAULT_DECIMALS);
        };
      }
    }
  }

};

const installDrilldown = function(chart, spec, baseOption) {
  // spec: { series: { <id>: [{name, data, type, ...}] } }
  if ((spec == null) || (spec.series == null)) { return; }
  const seriesById = spec.series;

  chart.on("click", function(params) {
    const pt = params?.data;
    if ((pt == null) || (typeof pt !== "object")) { return; }
    const id = pt.drilldown;
    if (!id || !seriesById[id]) { return; }
    let drillSeries = seriesById[id];
    if (!Array.isArray(drillSeries)) { drillSeries = [drillSeries]; }
    const newSeries = drillSeries.map(s => extend({}, s, { type: s.type || "bar" }));
    chart.setOption({ series: newSeries }, true, true);
    return showBackButton(chart, baseOption);
  });

};

const showBackButton = function(chart, baseOption) {
  const dom = chart.getDom();
  if (dom.querySelector(".echart-drilldown-back")) { return; }
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'echart-drilldown-back';
  button.textContent = '‹ Retour';
  Object.assign(button.style, { position: "absolute", top: "8px", right: "8px", zIndex: 10 });
  button.addEventListener("click", () => {
    chart.setOption(baseOption, true, true);
    button.remove();
  });
  // Make sure container is positioned so the button anchors correctly.
  if (getComputedStyle(dom).position === "static") {
    dom.style.position = "relative";
  }
  dom.append(button);
};


// Creates the chart of the element from its data-echarts options
export function createChart(element) {
  const opts = extend({}, data(element, "echarts") || {});
  const drilldownSpec = opts.__drilldown;
  if (drilldownSpec != null) { delete opts.__drilldown; }

  // Apply default text style if the option does not carry one.
  opts.textStyle = extend({}, DEFAULT_TEXT_STYLE, opts.textStyle || {});

  reviveFunctions(opts);
  hideInternalSeriesFromLegend(opts);
  applyDefaultToolbox(opts);
  applyDefaultFormatters(opts);

  const chart = echarts.init(element, 'v5');
  chart.setOption(opts);
  instances.set(element, chart);
  if (drilldownSpec != null) { installDrilldown(chart, drilldownSpec, opts); }
  return chart;
}

export function disposeChart(element) {
  const chart = instances.get(element);
  instances.delete(element);
  if (chart) chart.dispose();
}

export function echartFor(selector) {
  const element = typeof selector === 'string' ? document.querySelector(selector) : elements(selector)[0];
  return element ? (instances.get(element) || null) : null;
}
