# frozen_string_literal: true

class CviShapedRecord < ApplicationRecord
  self.abstract_class = true

  before_save :set_calculated_area, if: :shape_changed?

  scope :in_bounding_box, lambda { |bounding_box|
    where("#{self.table_name}.shape && #{Geo.envelope_sql(bounding_box)}")
  }

  def shape
    Geo.new_geometry(self[:shape])
  end

  def shape_changed?
    Geo.new_geometry(shape_before_last_save) != shape
  end

  def set_calculated_area
    self.calculated_area = Measure.new(shape.area, :square_meter).convert(:hectare)
  end
end
