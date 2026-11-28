// Setup of the legacy libraries (imported by legacy.js after jquery_ujs)
import { echartFor } from 'lib/echarts';
import { install as installUjs } from 'lib/ujs';

// Rails unobtrusive behaviours (data-confirm, data-method, data-remote)
installUjs();

window.L.Icon.Default.imagePath = '/assets';

// Chart of an element, for plugins
window.jQuery.echartFor = echartFor;
