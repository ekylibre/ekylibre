# frozen_string_literal: true

# NOTE: not used by the core application (audit of the Rails 8.1 upgrade).
# Kept because a plugin may use it: remove it if none does.
module Products
  class SearchByActivityProductionQuery
    def self.call(relation, activity_production: nil)
      relation
        .where(product_id: Product.where(activity_production: activity_production))
    end
  end
end
