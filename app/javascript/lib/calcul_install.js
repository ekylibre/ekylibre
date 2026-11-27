// Installs the calculation library on window.calcul and jQuery, at its place
// in the import order of the legacy scripts (app/javascript/legacy.js)
import { install } from 'lib/calcul';

install(window.jQuery, window.calcul);
