# Factories serialized by old RGeo versions use the `projector_class` key
# (`projectorclass` since RGeo 2.x)
module RGeo
  module Geographic
    module LegacyProjectorClassKey
      def init_with(coder)
        coder["projectorclass"] ||= coder["projector_class"] if coder.respond_to?(:[]=) && coder["projector_class"]
        super
      end
    end
    Factory.prepend(LegacyProjectorClassKey)
  end
end

# RGeo 3.0 projected geometries call unsafe_simplify(_preserve_topology) on
# their projection, which GEOS CAPI geometries only expose without prefix
module RGeo
  module Geos
    module CAPIGeometryMethods
      alias unsafe_simplify simplify unless method_defined?(:unsafe_simplify)
      alias unsafe_simplify_preserve_topology simplify_preserve_topology unless method_defined?(:unsafe_simplify_preserve_topology)
    end
  end
end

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
