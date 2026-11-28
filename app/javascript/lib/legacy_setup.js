// Setup of the legacy libraries (imported by legacy.js after jquery_ujs)
import { echartFor } from 'lib/echarts';

// jquery_ujs reads the href property (resolved URL): read the attribute
window.jQuery.rails.href = (element) => window.jQuery(element).attr('href');

window.L.Icon.Default.imagePath = '/assets';

// Chart of an element, for plugins
window.jQuery.echartFor = echartFor;
