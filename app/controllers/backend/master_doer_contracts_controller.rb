module Backend
  class MasterDoerContractsController < Backend::BaseController
    unroll translation: :fra, primary_key: :reference_name

    def show
      @master_doer_contract = MasterDoerContract.find_by(reference_name: params[:reference_name])
      return head(:not_found) unless @master_doer_contract

      respond_to do |format|
        format.json
      end
    end
  end
end
