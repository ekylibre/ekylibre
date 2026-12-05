# frozen_string_literal: true

# RGeo 3 renamed the projector of the geographic factories from
# Proj4Projector to Projector. Shapes serialized in YAML before (versions of
# products) name the former class in `projectorclass`, which
# RGeo::Geographic::Factory#init_with resolves with const_get: without this
# alias, reading such a version raises NameError, and so does every update of
# the product (Versionable#notably_changed? reads its last version).
module RGeo
  module Geographic
    Proj4Projector = Projector unless const_defined?(:Proj4Projector, false)
  end
end
