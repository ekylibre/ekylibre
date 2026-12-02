# frozen_string_literal: true

# Rails 5.2 typed the sum of an SQL expression with the type of the result
# column, so `items.sum('real_debit - real_credit')` gave BigDecimal 0.0 on an
# empty set. Rails 6.1+ uses a generic type and gives Integer 0, which is shown
# as "0 €" instead of "0,00 €" and makes later divisions integer ones.
# The SQL expressions summed in the app are all amounts: empty sums stay
# decimal.
module EmptySumAsDecimal
  private

    def type_cast_calculated_value(value, operation, type)
      if operation == 'sum' && value.nil? && type.instance_of?(ActiveModel::Type::Value)
        BigDecimal(0)
      else
        super
      end
    end
end

ActiveSupport.on_load(:active_record) do
  ActiveRecord::Relation.prepend(EmptySumAsDecimal)
end

# Relation#update_all as Ekylibre expects it:
# - Since Rails 6.0 it increments the optimistic locking column. Ekylibre
#   uses update_all as a silent update in many callbacks (bookkeeping, sums,
#   states...) while the record is still in memory, so the next save of that
#   record raised ActiveRecord::StaleObjectError. lock_version is kept unless
#   it is given explicitly.
# - Since Rails 8.0 relations with joins are updated with UPDATE ... FROM,
#   which makes the unqualified columns of their conditions ambiguous. They
#   are updated through a subquery on the primary key, as before.
module UpdateAllWithoutLocking
  def update_all(updates)
    if (joins_values.any? || left_outer_joins_values.any?) && klass.primary_key
      return klass.unscoped.where(klass.primary_key => except(:select).select(klass.primary_key)).update_all(updates)
    end

    if klass.locking_enabled? && updates.is_a?(Hash)
      column = klass.locking_column
      unless updates.key?(column) || updates.key?(column.to_sym)
        updates = updates.merge(column => Arel.sql("#{klass.quoted_table_name}.#{klass.connection.quote_column_name(column)}"))
      end
    end
    super
  end
end

ActiveSupport.on_load(:active_record) do
  ActiveRecord::Relation.prepend(UpdateAllWithoutLocking)
end
