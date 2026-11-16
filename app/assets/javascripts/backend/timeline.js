// Converted from a classic script: top-level declarations stay global
(function($) {
  'use strict';

  return $(document).on('click change', '*[data-toggle-timesteps]', function() {
    const element = $(this);
    if (element.hasClass("active")) {
      $(`.timestep.${element.data('toggleTimesteps')}`).addClass("hidden");
      element.removeClass("active");
    } else {
      $(`.timestep.${element.data('toggleTimesteps')}`).removeClass("hidden");
      element.addClass("active");
    }
    return false;
});

})(jQuery);
