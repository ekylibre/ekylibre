module Backend
  class MasterProductionsController < Backend::BaseController
    unroll translation: :fra, primary_key: :reference_name

    def show
      @master_production = MasterProduction.find_by(reference_name: params[:reference_name])
      return head(:not_found) unless @master_production

      respond_to do |format|
        format.json
      end
    end
  end
end
