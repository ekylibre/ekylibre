// Setup of the legacy libraries (imported first by legacy.js)
import { install as installUjs } from 'lib/ujs';
import { install as installNestedFields } from 'lib/nested_fields';
import { install as installCalcul } from 'lib/calcul';

// Rails unobtrusive behaviours (data-confirm, data-method, data-remote)
installUjs();

// Nested fields of forms (former cocoon.js)
installNestedFields();

window.L.Icon.Default.imagePath = '/assets';

// Calculation library of the plugins (window.calcul)
installCalcul(window.calcul);

