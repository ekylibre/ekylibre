// Calculation library (former calcul.js): number formatting, numerical
// values of fields (jQuery plugins numericalValue, extractNumericalValue,
// isCalculationResult, sum) and calculations described by data-use,
// data-calculate, data-calculate-round, data-divide-by and data-use-closest
// attributes. Installed on window.calcul and jQuery in the import order of the
// legacy scripts (see app/javascript/legacy.js); the behaviours using it are
// the calculation, balance (data-balance and data-difference), check-positive,
// equality-validation and auto-calculate Stimulus controllers
// (data-less-than-or-equal-to, used nowhere, is dropped).

export function computeValidity(element, selector, difference = false) {
  const $ = window.jQuery;
  let value = null;
  let equality = true;
  $(selector).each(function() {
    if (value == null) { value = $(this).numericalValue(); }
    if (value !== $(this).numericalValue()) { equality = false; }
  });
  equality = equality !== difference;
  if (element.hasClass("valid") && !equality) {
    element.removeClass("valid");
    element.addClass("invalid");
    element.trigger("change");
  } else if (element.hasClass("invalid") && equality) {
    element.removeClass("invalid");
    element.addClass("valid");
    element.trigger("change");
  } else if (equality) {
    element.addClass("valid");
  } else {
    element.addClass("invalid");
  }
}

export function install($, C) {

  // Format number to be read properly
  C.formatNumber = function(value, decimal, separator, thousand) {
    let deci = Math.round(Math.pow(10, decimal) * (Math.abs(value) - Math.floor(Math.abs(value))));
    let val = Math.floor(Math.abs(value));
    if ((decimal === 0) || (deci === Math.pow(10, decimal))) {
      val = Math.floor(Math.abs(value));
      deci = 0;
    }
    let valFormat = val + '';
    const nb = valFormat.length;
    let i = 1;
    while (i < 4) {
      if (val >= Math.pow(10, (3 * i))) {
        valFormat = valFormat.substring(0, nb - (3 * i)) + thousand + valFormat.substring(nb - (3 * i));
      }
      i++;
    }
    if (decimal > 0) {
      let decim = '';
      let j = 0;
      while (j < (decimal - deci.toString().length)) {
        decim += '0';
        j++;
      }
      deci = decim + deci.toString();
      valFormat = valFormat + separator + deci;
    }
    if (parseFloat(value) < 0) {
      valFormat = '-' + valFormat;
    }
    return valFormat;
  };

  // Format number simply
  C.formatNumber2 = function(value, precision, separator, thousand) {
    if (isNaN(value)) {
      return 'NaN';
    }
    let coeff = 1;
    if (value < 0) {
      coeff = -1;
    }
    const splitted = Math.abs(value).toString().split(/\./g);
    // alert(splitted.length);
    const integers = splitted[0].replace(/^0+[1-9]+/g, '');
    let decimals = (splitted[1] || '').replace(/0+$/g, '');
    if (decimals.length > precision) {
      decimals = decimals.substring(0, precision);
    }
    while (decimals.length < precision) {
      decimals = decimals + '0';
    }
    let formatted = integers;
    if (!/^\s*$/.test(decimals)) {
      formatted = formatted + separator + decimals;
    }
    if (coeff < 0) {
      formatted = "-" + formatted;
    }
    return formatted;
  };

  // Display a number with money presentation
  C.toCurrency = value => C.formatNumber2(value, 2, '.', '');

  C.toBudgetCurrency = function(value) {
    let res;
    if (Math.abs(value) > 100) {
      res = parseInt(value);
      return res.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    } else {
      return res = C.formatNumber2(value, 2, '.', '');
    }
  };

  // Auto-calculation
  C.autoCalculate = function() {
    $("*[data-use][data-auto-calculate]").each(function(){
      return C.calculate.call($(this), false);
    });
  };

  // Test change on value and trigger change event if value is really different
  C.changeNumericalValue = function(element, result, force) {
    if (force == null) { force = false; }
    if ((element.numericalValue() !== result) || force) {
      element.numericalValue(result);
      element.trigger("change");
    }
    return element;
  };

  // Adds a plugin to jQuery to work with numerical values.
  $.fn.numericalValue = function(newValue) {
    const element = $(this.get(0));
    if (isNaN(newValue) || (newValue === undefined) || (newValue === null)) {
      // Get
      let value = element.extractNumericalValue();
      let coeff = 1;
      if (/^\s*\-/.test(value)) { coeff = -1; }
      const commas = value.split(/\,/g);
      const points = value.split(/\./g);
      if ((commas.length === 2) && (points.length !== 2)) { // Metric notation
        value = value.replace(/\./g, "").replace(/\,/g, ".");
      } else if ((commas.length === 2) && (points.length === 2) && (commas[0].length > points[0].length)) {
        value = value.replace(/\./g, "").replace(/\,/g, ".");
      } else {
        value = value.replace(/\,/g, "");
      }
      value = parseFloat(value.replace(/[^0-9\.]*/g, ""));
      if (isNaN(value)) { return 0; }
      value *= coeff;
      return value;
    } else {
      // Set
      if (element.is("input")) {
        element.val(C.toCurrency(newValue));
      } else if (element.data("format") === 'budget') {
        element.html(C.toBudgetCurrency(newValue));
        element.data('trueValue', newValue);
      } else {
        element.html(C.toCurrency(newValue));
      }
      return element;
    }
  };


  // Adds a plugin to jQuery to work with numerical values.
  $.fn.extractNumericalValue = function() {
    const element = $(this);
    let value = undefined;
    if (element.is("select[data-value]")) {
      value = element.find("option:selected").attr(`data-${element.data('value')}`);
    } else if (element.is("select")) {
      value = element.find("option:selected").attr("value");
    } else if (element.is("input")) {
      value = element.val();
    } else {
      value = element.html();
    }
    if (value === undefined) { value = "0.0"; }
    return value;
  };

  $.fn.isCalculationResult = function() {
    const element = $(this);
    let neverUsed = true;
    $("*[data-calculate][data-use]").each(function() {
      return $($(this).data("use")).each(function() {
        if (this === element) { return neverUsed = false; }
      });
    });
    return neverUsed;
  };

  // Calculate result base on markup
  C.calculate = function(force){
    if (force == null) { force = false; }
    const element = $(this);
    let result = null;
    let use = element.data("use");
    if (use != null) {
      const closest = element.data("use-closest");
      if ((closest === null) || (closest === undefined)) {
        use = $(use);
      } else {
        use = element.closest(closest).find(use);
      }
      const calculation = element.data("calculate");
      if ((calculation === "multiplication") || (calculation === "mul")) {
        result = 1;
        use.each(function() {
          return result = result * C.calculate.call(this);
        });
      } else { // Sum by default
        result = 0;
        use.each(function() {
          return result = result + C.calculate.call(this);
        });
      }
      if (element.data("divide-by")) {
        result = result / C.calculate.call($(element.data("divide-by")));
      }

      const round = parseInt(element.data("calculate-round"));
      if (!isNaN(round)) {
        result = parseFloat(result.toFixed(round));
      }
    } else {
      return element.numericalValue();
    }

    C.changeNumericalValue(element, result, force);

    return result;
  };

  // Compute the sum of the elements
  $.fn.sum = function() {
    let result = 0;
    this.each(function() {
      return result = result + $(this).numericalValue();
    });
    return result;
  };


}

