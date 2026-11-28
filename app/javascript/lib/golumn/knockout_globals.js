// Golumn board of the animals (Knockout models and bindings), imported by the
// animal-golumns controller once the legacy scripts (knockout, jQuery) are
// evaluated
(function(ko, $) {

  if (!ko.constants) { ko.constants = {}; }
  ko.constants.ITEMKEY = 'ko_sortItem';
  ko.constants.INDEXKEY = 'ko_sourceIndex';
  ko.constants.LISTKEY = 'ko_sortList';
  ko.constants.PARENTKEY = 'ko_parentList';
  ko.constants.DRAGKEY = 'ko_dragItem';
  ko.constants.DROPKEY = 'ko_dropItem';
  ko.constants.CONTAINERKEY = 'ko_containerItem';
  ko.constants.GROUPKEY = 'ko_groupItem';
  return ko.constants.sortableIn = 0;

})(ko, jQuery);
