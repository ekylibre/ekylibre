require 'test_helper'

class GeoEnvelopeTest < Ekylibre::Testing::ApplicationTestCase
  test 'bounding boxes give an envelope of numbers only' do
    assert_equal 'ST_MakeEnvelope(-1.5, 45.0, 1.0, 46.25)', Geo.envelope_sql('-1.5,45,1,46.25')
    assert_equal 'ST_MakeEnvelope(-1.5, 45.0, 1.0, 46.25, 4326)', Geo.envelope_sql([-1.5, 45, 1, 46.25, 4326])
    ['1,2,3', '1,2,3,4,5,6', '0,0,1,1); DROP TABLE users; --', 'a,b,c,d', ''].each do |bounds|
      assert_raises(ArgumentError, bounds) { Geo.envelope_sql(bounds) }
    end
  end

  test 'records are found in bounding boxes' do
    assert_nothing_raised { RegisteredCadastralParcel.in_bounding_box('-1.0,45.0,1.0,46.0').to_a }
    assert_nothing_raised { RegisteredHydrographicItem.in_bounding_box(Geo.new_geometry('POINT(1 45)').buffer(1).bounding_box.to_bbox_string).to_a }
  end
end
