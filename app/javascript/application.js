// Application modules
import { Turbo } from '@hotwired/turbo-rails';
import 'lib/turbo_stream_actions';
// Bootstrap 5 data API (dropdowns, modals, tooltips, popovers)
import { Dropdown, Popover, Tooltip } from 'bootstrap';

// Turbo Drive handles links; forms are still submitted by the browser or by
// lib/ujs (remote forms), as controllers render invalid forms with 200
if (Turbo.config && Turbo.config.forms) {
    Turbo.config.forms.mode = 'off';
} else {
    Turbo.setFormMode('off');
}

// Dropdown menus are placed by the theme stylesheets, not by Popper, and
// tooltips and popovers stay at their placement (as with Bootstrap 3)
Dropdown.Default.display = 'static';
const withoutFlip = (config) => ({ ...config, modifiers: config.modifiers.filter((modifier) => modifier.name !== 'flip') });
Tooltip.Default.popperConfig = withoutFlip;
Tooltip.Default.offset = [0, 8];
Popover.Default.popperConfig = withoutFlip;
Popover.Default.offset = [0, 10];

// Links to an anchor of the page are not visits
document.addEventListener('turbo:click', (event) => {
    const href = event.target.getAttribute('href');
    if (href && href.charAt(0) === '#') event.preventDefault();
});
