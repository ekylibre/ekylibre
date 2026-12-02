require 'test_helper'
module Api
  module V1
    class ContactsControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
      connect_with_token

      test 'index gives the contacts created since the last synchronization' do
        entity = Entity.create!(last_name: 'Synchronized', nature: :contact)
        get :index, params: { last_synchro: 1.minute.ago.iso8601 }
        assert_response :ok
        json = JSON.parse(response.body)
        assert json.is_a?(Hash) || json.is_a?(Array)
        assert_includes response.body, entity.last_name
      end

      test 'index without date gives all the contacts' do
        get :index
        assert_response :ok
      end

      test 'picture of a contact without picture is not found' do
        get :picture, params: { contact_id: entities(:entities_001).id }
        assert_response :not_found
      end

      test 'picture of a contact is encoded in base64' do
        entity = Entity.create!(last_name: 'Pictured', nature: :contact)
        entity.picture.attach(io: File.open(Rails.root.join('test', 'fixture-files', 'cow_picture.jpg')), filename: 'cow_picture.jpg', content_type: 'image/jpeg')
        entity.save!
        get :picture, params: { contact_id: entity.id }
        assert_response :ok
        assert Base64.urlsafe_decode64(JSON.parse(response.body)['picture']).start_with?("\xFF\xD8".b)
      end
    end
  end
end
