# tl/tc helpers of the controllers, views and models
module Ekylibre
  module I18n
    module ContextualModelHelpers
      def tc(key, options = {}, **keywords)
        ::I18n.translate("models.#{model_name.singular}.#{key}", **options, **keywords)
      end
    end

    module ContextualModelInstanceHelpers
      def tc(key, options = {}, **keywords)
        ::I18n.translate("models.#{self.class.model_name.singular}.#{key}", **options, **keywords)
      end
    end

    module ContextualHelpers
      def tl(key, options = {}, **keywords)
        ::I18n.translate("labels.#{key}", **options, **keywords)
      end
    end
  end
end

ActionController::Base.send :extend, Ekylibre::I18n::ContextualHelpers
ActionController::Base.send :include, Ekylibre::I18n::ContextualHelpers
ActiveRecord::Base.send :extend, Ekylibre::I18n::ContextualModelHelpers
ActiveRecord::Base.send :include, Ekylibre::I18n::ContextualModelInstanceHelpers
ActionView::Base.send :include, Ekylibre::I18n::ContextualHelpers
