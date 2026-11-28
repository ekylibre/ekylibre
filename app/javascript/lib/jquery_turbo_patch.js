// Converted from a classic script: top-level declarations stay global
(function ($) {
    $.fn.ready = function (callback) {
        $(this).on('turbo:load', callback)
    };
})(jQuery);
