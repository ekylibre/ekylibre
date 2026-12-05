class ::Numeric
  def semester
    (self * 6).months
  end

  def trimester
    (self * 3).months
  end

  alias trimesters trimester
  alias semesters semester

  def rounded_localize(precision: 2, **options)
    round(precision).localize(precision: precision, **options)
  end

  alias round_l rounded_localize

  # 12.in_kilogram, 12.in(:kilogram)…
  Measure.units.each do |unit|
    define_method :"in_#{unit}" do
      Measure.new(self, unit)
    end
  end

  def in(unit)
    Measure.new(self, unit)
  end
end
