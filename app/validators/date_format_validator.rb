# frozen_string_literal: true

# NOTE: not used by the core application (audit of the Rails 8.1 upgrade).
# Kept because a plugin may use it: remove it if none does.
class DateFormatValidator < ActiveModel::EachValidator
  def validate_each(record, attribute, value)
    unless value.split(/\D/).size == 3
      record.errors.add(attribute, :invalid_date)
    end

    begin
      Date.parse(value)
    rescue ArgumentError
      record.errors.add(attribute, :invalid_date)
    end
  end
end
