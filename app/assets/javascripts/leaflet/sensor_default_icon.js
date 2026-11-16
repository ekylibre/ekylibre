// Converted from a classic script: top-level declarations stay global
/*
 * L.Icon.SensorDefault is the blue marker icon with white 'wi-fi' symbol used
 * by default for sensor positions. It behaves like DefaultIcon on all other accounts.
 */

L.Icon.SensorDefault = L.Icon.Default.extend({
  _getIconUrl: function (name) {
    var key = name + 'Url';

    if (this.options[key]) {
      return this.options[key];
    }

    if (L.Browser.retina && name === 'icon') {
      name += '-2x';
    }

    if (L.Browser.retina && name === 'icon') {
      return EkylibreAssets['map/marker/sensor-2x.png'] ;
    }
    if (name === 'shadow') {
      return EkylibreAssets['map/marker/shadow.png'] ;
    } else {
      return EkylibreAssets['map/marker/sensor.png'] ;
    }


    return path + '/marker-' + name + '.png';
  }
});
