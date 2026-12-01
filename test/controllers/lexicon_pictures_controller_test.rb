require 'test_helper'

class LexiconPicturesControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
  test 'show needs a signed in user' do
    get :show, params: { picture_domain: 'varieties', name: 'acer' }
    assert_response :redirect
  end

  test 'show gives the picture of the lexicon' do
    sign_in(users(:users_001))
    picture = MasterAgriculturalPicture.first
    get :show, params: { picture_domain: picture.domain, name: picture.name }
    assert_response :success
    assert_equal picture.mime_type, response.media_type
    assert_match 'immutable', response.headers['Cache-Control']

    get :show, params: { picture_domain: 'varieties', name: 'unknown_picture' }
    assert_response :not_found
  end
end
