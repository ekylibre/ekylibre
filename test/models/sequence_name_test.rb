require 'test_helper'

class SequenceNameTest < Ekylibre::Testing::ApplicationTestCase::WithFixtures
  test 'sequences of every usage have a name' do
    Sequence.usage.values.each do |usage|
      Sequence.where(usage: usage).delete_all
      sequence = Sequence.of(usage)
      assert sequence.persisted?, "Sequence of #{usage} must be made"
      assert sequence.name.present?, "Sequence of #{usage} must have a name"
    end
  end
end
