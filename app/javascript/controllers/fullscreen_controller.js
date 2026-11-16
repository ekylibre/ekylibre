import { Controller } from '@hotwired/stimulus';

// Element shown in full screen when clicked (dashboard grid, former
// backend/grid.js)
export default class extends Controller {
    open() {
        const element = this.element;
        const request = element.requestFullscreen || element.requestFullScreen || element.msRequestFullscreen
            || element.mozRequestFullScreen || element.webkitRequestFullscreen;
        if (request) {
            request.call(element);
        } else {
            console.warn('Cannot request fullscreen');
        }
    }
}
