class Admin::RestoreController < Admin::BaseController
  STATUS_KEY = 'ekylibre:admin:restore'.freeze

  def create
    if current_status[:status] == 'running'
      render json: { error: 'Une restauration est déjà en cours.' }, status: :conflict
      return
    end

    unless params[:archive].present?
      render json: { error: "Veuillez sélectionner un fichier d'archive." }, status: :unprocessable_entity
      return
    end

    file = params[:archive]
    filename    = File.basename(file.original_filename)
    tenant_name = File.basename(filename, '.*')
    unless Ekylibre::Tenant.valid_name?(tenant_name)
      render json: { error: "Le nom '#{tenant_name}' n'est pas un nom de tenant valide." }, status: :unprocessable_entity
      return
    end

    archive_dir = Rails.root.join('tmp', 'archives')
    FileUtils.mkdir_p(archive_dir)
    archive_path = archive_dir.join(filename)
    File.binwrite(archive_path, file.read)

    reset!
    bundle_bin = Gem.bin_path('bundler', 'bundle')
    pid = Process.spawn(
      { 'RAILS_ENV' => Rails.env, 'ARCHIVE' => archive_path.to_s, 'TENANT' => tenant_name },
      bundle_bin, 'exec', 'rake', 'admin:restore:run',
      chdir: Rails.root.to_s,
      out:   Rails.root.join('log', 'restore.log').to_s,
      err:   Rails.root.join('log', 'restore.log').to_s
    )
    Process.detach(pid)

    render json: { status: 'running', message: "Restauration de '#{tenant_name}' lancée..." }
  end

  def status
    render json: current_status
  end

  private

    def current_status
      result = Ekylibre::TaskStatus.read(STATUS_KEY)
      { status: result['status'] || 'idle', message: result['message'] || '' }
    end

    def reset!
      Ekylibre::TaskStatus.delete(STATUS_KEY)
    end
end
