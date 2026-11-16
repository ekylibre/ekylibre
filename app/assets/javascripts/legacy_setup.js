// Converted from a classic script: top-level declarations stay global
// Setup of the legacy scripts (imported in order by app/javascript/legacy.js)

// FIX Browser interoperability
// href function seems to be ineffective
$.rails.href = function (element) {
    return $(element).attr('href');
};

$(document).ready(function() {
  L.Icon.Default.imagePath = '/assets';
  $(".snippet-content > ul > li").click(function(e) {
    localStorage.scrollTop = $('.inner').scrollTop();
  });
  $('.inner').animate({ scrollTop: localStorage.scrollTop }, 0);
  $(".collapse").click(function(){
    localStorage.clear();
  });
});
