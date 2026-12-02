# frozen_string_literal: true

# Values written before the enums were enforced, read as nil since: payment
# delays typed in French or in the singular ("30 jours", "30 day") and default
# units that are not the base unit of their dimension ("gram", "kilo_bulk").
class NormalizeValuesOutsideEnums < ActiveRecord::Migration[8.1]
  PAYMENT_DELAYS = ['1 week', '30 days', '30 days, end of month', '60 days', '60 days, end of month'].freeze
  BASE_UNITS = { none: 'unity', volume: 'liter', mass: 'kilogram', surface_area: 'square_meter',
                 distance: 'meter', time: 'second', energy: 'joule' }.freeze

  def up
    %i[sales purchases sale_natures].each do |table|
      next unless column_exists?(table, :payment_delay)

      select_values("SELECT DISTINCT payment_delay FROM #{table} WHERE payment_delay IS NOT NULL").each do |value|
        next if PAYMENT_DELAYS.include?(value)

        normalized = normalize_delay(value)
        execute("UPDATE #{table} SET payment_delay = #{quote(normalized)} WHERE payment_delay = #{quote(value)}") if normalized
      end
    end

    return unless column_exists?(:product_nature_variants, :default_unit_name)

    select_values('SELECT DISTINCT default_unit_name FROM product_nature_variants WHERE default_unit_name IS NOT NULL').each do |value|
      next if BASE_UNITS.value?(value)

      unit = Onoma::Unit.find(value)
      base = unit && BASE_UNITS[unit.dimension.to_s.to_sym]
      execute("UPDATE product_nature_variants SET default_unit_name = #{quote(base)} WHERE default_unit_name = #{quote(value)}") if base
    end
  end

  def down
    # Former values are not kept
  end

  private

    def normalize_delay(value)
      text = value.to_s.downcase.strip
      end_of_month = text.match?(/fin de mois|end of (the )?month/)
      count = text[/\d+/]&.to_i
      unit = if text.match?(/semaine|week/) then 'week'
             elsif text.match?(/jour|day/) then 'day'
             end
      return '1 week' if unit == 'week' && count == 1
      return nil unless unit == 'day' && [30, 60].include?(count)

      ["#{count} days", (', end of month' if end_of_month)].join
    end

    def quote(value)
      connection.quote(value)
    end
end
