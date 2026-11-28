// Application modules
import { Turbo } from '@hotwired/turbo-rails';
import 'lib/turbo_stream_actions';

// Turbo Drive handles links; forms are still submitted by the browser or by
// lib/ujs (remote forms), as controllers render invalid forms with 200
if (Turbo.config && Turbo.config.forms) {
    Turbo.config.forms.mode = 'off';
} else {
    Turbo.setFormMode('off');
}

// Links to an anchor of the page are not visits
document.addEventListener('turbo:click', (event) => {
    const href = event.target.getAttribute('href');
    if (href && href.charAt(0) === '#') event.preventDefault();
});
