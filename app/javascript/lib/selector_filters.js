// Selectors depending on others (former selector.js): details of the
// selected record (data-add-details, at the date of data-add-details-on) and
// selectors filtered by the selected record (data-filter-unroll).
/* eslint-disable */
const $ = (...args) => window.jQuery(...args);

export const displayDetails = function(detailedInput) {
  const cell = $(detailedInput).closest('td');
  $(cell).find('.added-details').remove();
  $(cell).removeClass('with-details');
  const id = $(detailedInput).next('.selector-value').val();
  const date = $(detailedInput).closest('form').find($(detailedInput).data('add-details-on')).val();
  if (!id || !date) { return; }
  const url = $(detailedInput).data('add-details').replace(/:id/, id) + `?date=${date}`;
  const request = window.jQuery.get(url);

  return request.success(function(data) {
    $(detailedInput).closest('.selector').append(data);
    return $(cell).addClass('with-details');
  });
};

export const filterableUnroll = {
  filter($filteringUnroll, options) {
    const filterId = $filteringUnroll.selector('value');
    if (!filterId) { return; }

    const $filteredUnroll = this._retrieveFilteredUnroll($filteringUnroll);
    const url = $filteredUnroll.data('filters-url');
    const values = this._retrieveValues($filteredUnroll, $filteringUnroll);

    return window.jQuery.getJSON(url, window._.merge(values, {filter_id: filterId}))
      .done(data => {
        this._handleEnable($filteredUnroll, $filteringUnroll, options.stayDisabled);
        if (data.scope_url) { this._handleScope($filteredUnroll, data.scope_url); }
        if (data.new_url) { this._handleNew($filteredUnroll, data.new_url); }
        this._handleClear($filteredUnroll, data.clear);
        if (data.disable) { return this._handleDisable($filteredUnroll, $filteringUnroll, data.disable); }
    }).fail(e => {
        this._handleDisable($filteredUnroll, $filteringUnroll, window.I18n.translate('front-end.unroll.server_error'));
        return console.error('Error while trying to filter an unroll', e);
    });
  },

  _handleEnable($filteredUnroll, $filteringUnroll, stayDisabled) {
    if (!stayDisabled) {
      $filteredUnroll.attr('disabled', false);
      $filteredUnroll.siblings(':last').removeClass('disabled');
    }
    if ($filteredUnroll.data('msg-container')) { return $filteredUnroll.closest($filteringUnroll.data('parent')).find($filteredUnroll.data('msg-container')).text(''); }
  },

  _handleScope($filteredUnroll, scope_url) {
    $filteredUnroll.data('selector', scope_url);
    return $filteredUnroll.attr('data-selector', scope_url);
  },

  _handleNew($filteredUnroll, new_url) {
    $filteredUnroll.data('selector-new-item', new_url);
    return $filteredUnroll.attr('data-selector-new-item', new_url);
  },

  _handleDisable($filteredUnroll, $filteringUnroll, disable) {
    $filteredUnroll.attr('disabled', true);
    if ($filteredUnroll.data('msg-container')) { return $filteredUnroll.closest($filteringUnroll.data('parent')).find($filteredUnroll.data('msg-container')).text(disable); }
  },

  _handleClear($filteredUnroll, clear) {
    if (clear) { return $filteredUnroll.first().selector('clear', false); } else { return $filteredUnroll.trigger('selector:change', [null, null, { manuallyTriggered: true }]); }
  },

  _retrieveFilteredUnroll($filteringUnroll) {
    return $filteringUnroll.closest($filteringUnroll.data('parent')).find($filteringUnroll.data('filter-unroll'));
  },

  _retrieveValues($filteredUnroll, $filteringUnroll) {
    const selectedValue = $filteredUnroll.next('.selector-value').val();
    const retrievedIds = [];
    if ($filteringUnroll.data('retrieve-unroll')) {
      $($filteringUnroll.data('retrieve-unroll')).each(function() {
        return retrievedIds.push($(this).selector('value'));
      });
    }

    return { retrieved_ids: retrievedIds, selected_value: selectedValue };
  }
};
