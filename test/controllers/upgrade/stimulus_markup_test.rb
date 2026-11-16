require 'test_helper'

module Upgrade
  # Behaviours moved from legacy jQuery scripts to Stimulus controllers
  # (app/javascript/controllers): the markup declares the controllers
  module StimulusMarkup
    class NumericInputsTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
      tests Backend::LoansController

      setup { sign_in(create(:user)) }

      test 'numeric inputs are text inputs normalized by the numeric-input controller' do
        get :new
        assert_response :success
        assert_select 'input.numeric' do |inputs|
          inputs.each do |input|
            assert_equal 'text', input['type']
            assert_includes input['data-controller'].split, 'numeric-input'
            assert_includes input['data-action'], 'keyup->numeric-input#step'
            assert_nil input['oninput'], 'No inline JavaScript'
          end
        end
      end
    end

    class AlwaysCheckTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
      tests Backend::ProductNatureCategoriesController

      setup { sign_in(create(:user)) }

      test 'depreciable checks and locks asset fixable' do
        get :new
        assert_response :success
        assert_select '#product_nature_category_depreciable[data-controller~="always-check"]' \
                      '[data-always-check-selector-value="input#product_nature_category_asset_fixable"]'
      end
    end
  end
end
