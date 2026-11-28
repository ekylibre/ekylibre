// Setup of the legacy libraries (imported by legacy.js after jquery_ujs)

// jquery_ujs reads the href property (resolved URL): read the attribute
window.jQuery.rails.href = (element) => window.jQuery(element).attr('href');

window.L.Icon.Default.imagePath = '/assets';
