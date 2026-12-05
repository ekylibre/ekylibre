# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Ekylibre is a multi-tenant Farm Management Information System (FMIS) built on Rails 8.1 / Ruby 4.0 / PostgreSQL+PostGIS. Each farm is an isolated PostgreSQL schema (tenant) managed by the `ros-apartment` gem. No Java, no Node.js and no Redis are needed.

## Development Environment

All development runs inside Docker:

```bash
# Start the full stack (Rails on :3000, PostgreSQL on :5431, Solid Queue jobs)
docker compose -f docker/dev/docker-compose.yml up

# Shell in the app container
docker compose -f docker/dev/docker-compose.yml exec app bash

# Rails console
docker compose -f docker/dev/docker-compose.yml exec app bundle exec rails c

# Logs
docker compose -f docker/dev/docker-compose.yml logs -f app
```

The app container runs `bundle install` automatically on startup. Plugins from `Gemfile.local` are loaded via the main `Gemfile` (no rebuild needed to add plugins).

## Running Tests

Tests need the theme stylesheets (`bin/rails dartsass:build`, run by `test:prepare`). `LEXICON_KEEP=true` reuses an already loaded test lexicon (saves ~10 minutes).

```bash
# All tests
bundle exec rake test

# Single file
bundle exec ruby -Itest test/models/activity_test.rb

# Single test method
bundle exec ruby -Itest test/models/activity_test.rb -n test_something

# With coverage
COVERAGE=true bundle exec rake test
```

Lint with `bundle exec rubocop` (style of `.rubocop_ekylibre.yml`, former offenses listed in `.rubocop_todo.yml`) and `bundle exec haml-lint` (`.haml-lint_todo.yml`); regenerate the todo files with `rubocop --auto-gen-config --auto-gen-only-exclude --exclude-limit 10000 --no-offense-counts --no-auto-gen-timestamp` and `haml-lint --auto-gen-config --auto-gen-exclude-limit 10000`.

Tests use **Minitest**. The test tenant is always named `test` and is switched via Apartment middleware in test env.

Every routed controller has a test under `test/controllers` (mirroring `app/controllers`). `test_restfully_all_actions` (`test/test_helper.rb`) generates the tests of the actions from their names; it reads fixtures (`fixture:`/`fixture_options:` params) or, for models without fixtures, records built by its `records: -> { [first, second] }` option. `assert_lexicon_import(model)` plays the `pick`/`incorporate` actions of `importable_from_lexicon` controllers. Upgrade regressions (lists, Turbo Streams, attachments, layout…) are tested in `test/controllers/upgrade`. Without `GPG_EMAIL`, the test helper makes a throwaway GPG key so that printed documents are signed. It also sets a default `MAILER_SENDER` (Devise and registration mails need a sender, set it in production too). Tests calling live APIs are skipped without their keys (`INSEE_SIRENE_API_KEY`).

GitHub Actions (`.github/workflows/tests.yml`) audits the gems (`bundle-audit`) and the import map packages (`importmap audit`), lints (RuboCop, haml-lint), runs the tests in 4 shards (`ruby:4.0-trixie` container, PostGIS 13 service, database loaded by `rake db:test:load_postgis_structure`), then merges their coverage (`test/ci/merge_coverage.rb`, profile of `.simplecov`: HTML and Cobertura reports as artifact, summary per group in the run summary). The test lexicon is the package of `test/fixture-files/lexicon` (`6.0.2-test`): records used by tests must exist in its CSV files, and `lexicon.sum` holds their SHA-256.

## Tenant Management

```bash
# IMPORTANT: lexicon must be loaded before any first_run (local setup only)
rake lexicon:load

# Case A — Fresh tenant from a first_run folder with a manifest (`demo`, …):
#   first_run creates the tenant itself; do NOT also call tenant:init,
#   it would pre-create a user and catalogs that then collide with the manifest.
TENANT=myfarmer rake first_run FOLDER=demo HARD=true

# Case B — Blank tenant for ad-hoc dev (no manifest-driven first_run after):
TENANT=myfarmer rake tenant:init EMAIL=admin@example.com PASSWORD=secret

# Drop a tenant
TENANT=myfarmer rake tenant:drop

# Admin UI (HTTP Basic auth via ADMIN_USERNAME/ADMIN_PASSWORD env vars;
# without them the admin is closed, admin/admin in development and test)
http://localhost:3000/admin
```

Both uppercase (`TENANT`, `FOLDER`, `HARD`, `MODE`) and lowercase (`tenant`, `folder`, `mode=hard`) env vars are accepted by the `first_run` task. `PATH` stays reserved for the shell lookup path.

Secrets never live in a committed `manifest.yml`. `settings_exchanger` picks them up from ENV when present (manifest wins over ENV only if a value is actually set):

- Stripe SAASY: `STRIPE_CUSTOMER_ID`, `STRIPE_SUBSCRIPTION_ID` (also accepted via `tenant:init` under the historical names `CUS_ID`, `SUB_ID`).
- External API keys stored as `Identifier` rows: `OPENWEATHERMAP_API_KEY`, `GROQ_API_KEY`, `MISTRAL_API_KEY`, `AGROMONITORING_API_KEY`.

The `config/tenants.yml` file lists active tenants per Rails environment. `Ekylibre::Tenant` wraps the Apartment gem — use it, not Apartment directly.

## Key Architectural Patterns

### Multi-tenancy

Apartment uses PostgreSQL schemas. The middleware stack selects the tenant via subdomain (prod), `HTTP_X_TENANT` header, or `TENANT` env var (dev). Routes under `/admin` bypass the elevator — they run without any tenant context.

### Routing

Three namespaces: `backend` (authenticated ERP), `api/v1` and `api/v2` (token auth), `admin` (HTTP Basic, tenant management). The root redirects to `backend/dashboards#home` when authenticated or to Devise sign-in otherwise.

### Models

- STI is used extensively: `ProductNature`, `ProductNatureVariant`, `ProductNatureCategory` each have type columns mapping to subclasses under `VariantTypes::`, `Variants::`, `VariantCategories::` namespaces.
- `app/models/lexicon/` contains `Master*` and `Registered*` read-only reference models (backed by the shared `lexicon` PostgreSQL schema, never modified at runtime).
- `app/models/bookkeepers/` contains accounting journal entry writers (called from model callbacks via `Ekylibre::Record::Bookkeep`).
- `lib/ekylibre/record/` contains model mixins: `Autosave`, `Bookkeep`, `HasShape`, `Sums`, etc.
- Enumerated attributes use `has_enum` (`Ekylibre::Record::HasEnum`): Rails enums of string values with a presentation layer (`record.state.text`, `Model.state.values/options`, `state == :draft`, predicates). Translations stay under `enumerize.*` keys. Nomenclature references (`refers_to`) use an inclusion validation.
- No `eval` of generated code: use `define_method`/`define_singleton_method`.
- Bounding boxes reach SQL through `Geo.envelope_sql` (`in_bounding_box` scopes): it only lets numbers through.

### Business code outside models

- `app/services`: service objects (computations, builders, printers, `*Interactor` classes, FEC exports…), namespaced by domain folder (`interventions/`, `accountancy/`…). Add new ones there, not in a new top-level folder.
- `app/queries`: query objects returning relations (`*Query`).
- `app/decorators`: Draper presenters of the views.
- `app/integrations`: `ActionIntegration` clients, required at boot by `Ekylibre.load_integrations`.

### Extensions of Ruby and Rails

Extensions of the Ruby classes live in `lib/core_ext` (`'key'.tl`, `12.in_kilogram`, `String#ascii`, `Maybe`…), patches of Rails and of the gems in `lib/rails_ext` (one file per patched library, with the reason of the patch). They are not autoloaded: `config/initializers/10-extensions.rb` requires them in order, add new files to its lists. The rest of `lib/` is autoloaded once (not reloaded in development).

### Exchangers

`app/exchangers/` contains data import/export adapters for 30+ agricultural software formats (Isagri, Telepac, Vinifera, etc.). Each exchanger subclasses `ActiveExchanger::Base` and implements `import` or `export`.

### Onoma

The `onoma` gem provides the agricultural nomenclature (crops, units, variants, countries, currencies). Look up items with `Onoma::ProductNatureVariant.find(:wheat)`. Many model attributes `refers_to` Onoma items.

### Lexicon

The `lexicon` PostgreSQL schema is shared across all tenants (persistent schema). It holds the reference data of [Lexicon](https://lexicon.osfarm.org), in two parts set by `config/lexicon.yml`:

- **local** datasources (variants, productions, phytosanitary products, units, prices…, ~30 MB): `rake lexicon:load` downloads their packages from the public repository `https://lexicon-packages.osfarm.org` (`LEXICON_PACKAGES_URL`; with `LEXICON_API_KEY`, the `ekylibre` bundle of the API, which adds the datasources reserved to members: agroedi, vine varieties, seeds…), checks their sha256, builds them in `lexicon__next`, adds the tables and columns listed in `db/lexicon_structure.sql` that the packages lack, then swaps the schemas in one transaction (`Ekylibre::Lexicon::PackageLoader`). `rake lexicon:update` (run by the start scripts) reloads only when the repository designates new versions; `rake lexicon:status` compares them. Packages are cached in `db/lexicon/packages/`.
- **remote** datasources (cadastre, hydrography, weather, postal codes, graphic parcels, natural zones, quality signs, cadastral prices…, tens of GB): never loaded. Their models include `Ekylibre::Lexicon::Remote::Dataset`; while their table is empty, the scopes used on them (`where`, `find_by`, `in_bounding_box`, `shape_intersecting`, `buffer_intersecting`, `of_nature`, `for_station_id`, `between`…) return a `Remote::Relation` evaluated by `POST <LEXICON_API_URL>/records/<table>.json` (cached 12 h in `Rails.cache`). Without key the API serves 150 rows a page and 30 requests a minute: production needs `LEXICON_API_KEY`. A model reading a remote table through raw SQL or a join gets nothing: use the scopes. Loading a remote datasource locally (bundle `around` of Lexicon) makes its models read SQL again.

`db/lexicon_structure.sql` lists the lexicon tables the application reads; update it when a model starts reading a new table or column. `LEXICON_SOURCE=legacy rake lexicon:load` keeps the former single MinIO package (`.lexicon-version`), still used by the test suite.

### FirstRun

`lib/ekylibre/first_run/` handles tenant initialization from data folders in `db/first_runs/<folder>/`. Each folder may ship its own `loaders.yml` (preferred, see `db/first_runs/demo/loaders.yml`); otherwise the global `lib/ekylibre/first_run/loaders.yml` is used as fallback. `rake first_run FOLDER=demo TENANT=name` runs them all in a single transaction (unless `HARD=true`).

`db/first_runs/demo/` is a mirror of the public CC-BY-SA `demo-data` repo. Refresh with `bin/sync_demo_data` (expects `DEMO_DATA_PATH` to point at a `demo-data` clone, defaults to `../demo-data`). The script writes `db/first_runs/demo/.source_sha` with the demo-data HEAD short SHA; `test/lib/ekylibre/demo_source_sync_test.rb` keeps that marker well-formed. Extrapolation of the dataset for new campaigns lives in `demo-data/bin/` (telepac, operations, compta, cheptel runners).

### Plugins

Plugins are Rails engines (gems) loaded via `Gemfile.local`, `Gemfile.plugins` or `CUSTOM_PLUGIN_GEMFILE` (`docker/prod/Gemfile.prod` for the production image). They follow the same conventions as the main app and plug themselves from their engine initializers through the API listed in `lib/ekylibre/plugin.rb`: `Ekylibre::Extension.insert_css_file`/`insert_js_file`, `Ekylibre::View::Addon.add`, `Ekylibre::Navigation.tree`, `Ekylibre::Access.load_file`, `Ekylibre::Hook.subscribe`, and objects answering `themes` in `Ekylibre::Application.instance.plugins`. Keep these names and signatures: the plugin repositories (`github.com/ekylibre/ekylibre-*`, branch `5.0-final`) rely on them. The former `Plugfile` loader (`plugins/` folder) is gone; `Ekylibre::Plugin.gems` lists the gems declared outside the main `Gemfile`. The core never tests whether a plugin is loaded (`defined?(EkylibreXxx)`): it publishes events (`Ekylibre::Hook`, e.g. `equipment_destroy` with the `provider` of the equipment) and plugins draw their own routes (`config/routes.rb` of the engine, redeclaring the concerns they use). The HVE models (`Hve*`) live in the core (certification threshold, CMR snapshot year); the `ekylibre-hve` plugin brings the controllers, views, routes and scoring (its tests live in the plugin). The `TENANT` env var and SSH keys are available in the dev container.

## Database

```bash
# Schema format is SQL (not Ruby)
# Never edit db/structure.sql manually — it's generated by migrations

# Run migrations on all tenants
rake db:migrate  # runs on public schema
rake tenant:migrate  # runs on all tenant schemas

# The lexicon schema is separate and loaded via:
rake lexicon:load
```

### Regenerating db/structure.sql

`db/structure.sql` is `pg_dump` of `ekylibre_development`. It captures the `public` and `postgis` schemas; the `lexicon` schemas are excluded (`config/initializers/structure_dump.rb`), their expected tables live in `db/lexicon_structure.sql`. `rake db:structure:clean` runs after each dump (schemas and extensions created only if missing, no `\restrict` nor `SET transaction_timeout` lines) so that `db:prepare` loads it on any database. Apartment uses it to clone new tenant schemas (`config.use_sql = true`), so any dirty state in it propagates to every newly created tenant.

Canonical regen procedure (no tenants in dev — check first with `Ekylibre::Tenant.list`):

```bash
# 1. Drop only `public` (preserve postgis + lexicon)
docker compose -f docker/dev/docker-compose.yml exec db env PGPASSWORD=ekylibre \
  psql -h localhost -U ekylibre -d ekylibre_development -v ON_ERROR_STOP=1 \
  -c "DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;"

# 2. Recreate public from migrations
docker compose -f docker/dev/docker-compose.yml exec app bundle exec rake db:migrate

# 3. Dump
docker compose -f docker/dev/docker-compose.yml exec app bundle exec rake db:structure:dump
```

The `CASCADE` drop removes anything that was added to `public` outside migrations — historically `hstore`, `pg_cron`, `gist_geometry_ops`, legacy `st_asbinary(text)`/`st_astext(bytea)` compat functions. Re-add them only if app code needs them (none does today; `postgis` schema provides `st_astext`/`st_asbinary` and is in `schema_search_path`).

### Warning: postgis CASCADE corruption

The `kartoza/postgis:13` image re-runs `docker/db/init.sql` on every restart. Without the `IF EXISTS` guard at lines 7-16 of that file, the script silently executes `DROP EXTENSION postgis CASCADE` — which drops **every geometry/geography column** in every schema (`shape`, `geolocation`, `working_zone`, `support_shape`, etc.) without erroring. Symptom: `PG::UndefinedColumn` on geometry columns at runtime, even though migrations and code still reference them. If you ever see this, regen `structure.sql` via the procedure above (a single `pg_dump` after a corruption event will commit the bad state — see commit `3815900722` which lost 80 geometry columns this way).

## Views

Templates use **HAML**. The backend layout (`app/views/layouts/backend.html.haml`) uses a beehive/cell dashboard system. Dialog/popover layouts exist for modal content. The admin interface uses a plain `app/views/layouts/admin.html.haml` with no tenant dependencies.

### Assets (no Node.js)

- **Propshaft** serves `app/assets`, `app/javascript` and `vendor/javascript`.
- **Stylesheets**: themes (`app/themes/<theme>/stylesheets`, linked in `app/assets/stylesheets/themes`) are built by **Dart Sass** (`dartsass-rails`, see `config/initializers/dartsass.rb`) into `app/assets/builds` — run `bin/rails dartsass:build` (or `dartsass:watch`). Bootstrap 5.3 SCSS comes from the `bootstrap` gem (Dart Sass load path; components only, no reboot: the theme keeps its Bootstrap 3 look, with legacy normalize/type/labels copies in `app/themes/tekyla/stylesheets/legacy/`), Font Awesome SCSS comes from its gem (not required at runtime), npm CSS is vendored in `vendor/stylesheets`. Forms use the Bootstrap 5 classes (`field-group`, `form-label`, `field-controls`, `input-group`/`input-group-text`, `invalid-feedback` with `is-invalid` on the input, `form-text`); Bootstrap data attributes are `data-bs-*`. Use `image-url()`/`font-url()` (defined in `_asset_urls.scss`) or absolute `url("/logical/path")`.
- **JavaScript modules** (`app/javascript`) are loaded with **import maps** (`config/importmap.rb`). Libraries are vendored with `bin/importmap pin <package>@<version>`. Use bare specifiers (`services/i18n`, never relative paths). TinyMCE (email templates, `rich_text_editor` controller) is pinned file by file without preload (core, model, theme, icons, plugins, skins as JS, `tinymce-i18n` French with `--from jsdelivr`): upgrade all its pins to the same version. HTTP calls go through `lib/http` (fetch).
- **No jQuery**: the code is native DOM (helpers in `lib/dom`: `on` delegation returning an unbind function, `dispatch`, `show`/`hide`, `data`, `query` with the `:visible`/`:hidden` pseudos of the markup, `toParams`, `serializeForm`), Bootstrap 5 (`bootstrap` and `@popperjs/core` pins; modals through `lib/ekylibre_modal` `showModal`/`hideModal`/`Modal`) and fetch (`lib/http`: `get`/`post`/`request`, `turboStream`). Custom events are bubbling `CustomEvent`s carrying their data in `detail`: `selector:*` (`selectorDetail(event)`: `selected`, `wasInitializing`, `options`), `cocoon:*` from the native nested fields of `lib/nested_fields` (`nestedItem(event)`), `ajax:*` from `lib/ujs` (`eventDetail(event)`, arrays like rails-ujs), `iceberg:*`, `mapchange`… Plugins must not use `window.jQuery` either.
- **Libraries without npm release** (`vendor/javascript/legacy`, pinned as `legacy/*`: the WebGL heatmap and its Leaflet layer, a customized `L.KML`, the cartography reactive measure) are copied by hand; prefer an import map pin of the npm release (ECharts is pinned to its official `dist/echarts.esm.min.js`, jspm cannot build it). `lib/leaflet` loads Leaflet with its plugins and patches (setting `window.L` first for the plugins reading it), `lib/echarts` imports ECharts. Every module imports what it uses (`leaflet`, `lodash`, `moment`, `services/i18n`…), never `window.*`. `app/javascript/legacy.js` only lists the entries set up before the Stimulus controllers (`lib/legacy_setup`: ujs, nested fields, calcul; selector, map widgets). The `legacy_globals` module exposes the plugin API on `window` (`ekylibre`, `L`, `_`, `moment`, `I18n`, `calcul`, `Behave`, `DynamicModal`, the `visualization`/`mapeditor` layer registries of `lib/registries`…, see `JavascriptsHelper#javascript_tags`): keep these names and signatures, the application itself does not read them. Modals: `components/modal` (built on the fly, `DynamicModal`, ajax dialogs) and `lib/ekylibre_modal` (existing markup) both use Bootstrap modals; ajax dialogs are `lib/dialog` (`ekylibre.Dialog.open` is a facade of it). Widgets are native classes (`lib/widget`): get them with `selectorFor(input)` (`lib/selector`), `mapEditorFor(element)` (`lib/map_editor`), `visualizationFor`…, set up by Stimulus controllers (and lazily by these getters). Rails unobtrusive behaviours (`data-confirm`, `data-method`, `data-remote`, `data-disable-with`) are handled by `lib/ujs` (it leaves alone submit events already prevented; a form nested in another one does not bubble its `submit` event to `document`, handle it on an ancestor below the outer form); remote requests answer Turbo Streams (custom `show_modal` and `trigger` actions in `lib/turbo_stream_actions`), JavaScript responses are never evaluated. Modules are strict: declare every variable. Inline scripts using them must wait for `DOMContentLoaded`.
- **Stimulus controllers** (`app/javascript/controllers/<name>_controller.js`, eager loaded) hold the page behaviours. Keep the existing data attributes (CSS and plugins rely on them) and add `data-controller` where the markup is generated (views, helpers, `Backend::FormBuilder`, SimpleForm inputs). Controllers applying to every matching element of a page are listed in `JavascriptsHelper::GLOBAL_STIMULUS_CONTROLLERS` and set on the layout bodies. Global controllers delegate their handlers on `document` (`on` of `lib/dom`) and unbind them on disconnect. Trigger behaviours with real events: `element.click()`, `form.requestSubmit()`, `dispatch(element, 'change')`. Controllers are registered by the module generated by `JavascriptsHelper#stimulus_controllers_tag` (static imports, no eager loading), after the legacy scripts are evaluated and before `DOMContentLoaded`: they are connected before the page load (`turbo:load`). In controllers, wait for the page load (`turbo:load`) with `onPageLoad` (`lib/page_load`, once, cancelled on disconnect). Behaviours on elements inserted and filled in the same task (nested lines filled by a script) belong to global controllers delegating events, as controllers of inserted elements connect after the task. Shared non-controller code lives in `app/javascript/lib` (`lib/trade` for item amounts, `lib/calcul`…).
- Images needed by JS get digested paths through `window.EkylibreAssets`.

## Attachments

Active Storage (`has_picture` and `has_file`, see `lib/ekylibre/record/acts/{picturable,attachable}.rb`). Blob keys are prefixed by the tenant and the `TenantDisk` service stores files in `private/storage/<tenant>/` (`STORAGE_PATH`, `Ekylibre::Tenant.storage_directory`): tenant dumps (`storage/` in the archive), restores, renames and drops include them, blob keys are rewritten when a tenant is renamed or restored under another name. `storage` and `public` are reserved tenant names (`Ekylibre::Tenant::RESERVED_NAMES`); `Ekylibre::Tenant.valid_name?` checks names coming from requests or archives (admin, restore). Signed blob ids include the tenant in their purpose (blob ids restart in every schema). The former Paperclip metadata columns (`<name>_file_name`, `_content_type`…) are kept up to date by both `has_file` and `has_picture`. Former Paperclip files are copied with `rake attachments:migrate_to_active_storage`. Document text and pages count are read with poppler/tesseract.

## Charts

`ChartsHelper` `<type>_chart(series, options)` (`column_chart`, `pie_chart`, `line_chart`…) renders ECharts 6 (`data-echarts`, `echart` Stimulus controller, `v5` theme of `echarts/theme/v5` to keep the look of ECharts 5); the options keep the Highcharts vocabulary of the former charts (`x_axis`, `y_axis`, `plot_options`, `tooltip: { point_format: }`…) and are translated by the helper. `<type>_highcharts` are deprecated aliases.

## Printing

Documents are Liquid HTML templates converted to PDF by **WeasyPrint** (`lib/ekylibre/document_management`). Aggregators (`lib/aggeratio`) are plain Ruby classes registered in `Aggeratio::AGGREGATORS`.

## Translations

The app supports `eng` (default, reference) and `fra` — declared in `config/initializers/i18n.rb`. Other directories under `config/locales/` (`ita`, `por`, `cmn`, `jpn`, `arb`, `deu`, `spa`) are dormant archives, not loaded at runtime.

### Update & sort

```bash
# Regenerate all locale files (sort keys, mark missing entries with leading "# ")
docker compose -f docker/dev/docker-compose.yml exec app bundle exec rake clean:locales

# Dry-run: report completion % without writing
DRY_RUN=true rake clean:locales
```

The task fails if any plugin is registered (`Cannot clean locales if plugins are activated`) — disable `Gemfile.local`/`Gemfile.plugins` first.

### Missing entries convention

`Clean::Support.missing_prompt` is `"# "`. Untranslated entries are written as commented lines: `# key: "Humanized default"`. Reviewers can search for `^\s*#\s+\S` to find untranslated keys.

Orphan markers: `#~` (auto-derivable from another scope), `#?` (key not found in source code anymore), `#<` (parent reference inside nomenclatures).

### Completion helpers

```bash
# Decomment auto-humanized missing entries (use after rake clean:locales)
bin/decomment_locales.rb [locale] [file]

# Machine-translate fra missing entries via DeepL (eng→fra)
DEEPL_API_KEY=xxx bin/translate_locales_deepl.rb [file_glob]
DRY_RUN=true bin/translate_locales_deepl.rb     # count without API calls
DEEPL_API_PRO=true bin/translate_locales_deepl.rb # use api.deepl.com
```

The DeepL script protects `%{...}` and `{{...}}` placeholders, escapes XML chars, retries on HTTP 429, and only touches single-line entries (skips `|` block scalars).

### Known limitations

- `Clean::Support.hash_diff` accumulates `#?` markers on orphan multi-line block entries (only impacts `fra/mailers.yml` today — non-breaking).
- Multi-line block entries (`# key: |`) are skipped by `decomment_locales.rb` and `translate_locales_deepl.rb` — handle manually if needed.
- Some YAML keys (with spaces or dots, e.g. enum values `1 week`, `liquid_10_25_d1.4`) fall outside the decomment regex; they remain commented as humanized defaults.

## Background Jobs

**Solid Queue** (`bin/jobs`), with its own `queue` database (Solid Cache and Solid Cable also have their own `cache`/`cable` databases, see `config/database.yml`): their connections are not affected by tenant switching. Every job (`ActiveJob::Base`, so Active Storage and mailer jobs too, see `config/initializers/active_job_tenant.rb`) serializes the current tenant and switches to it around `perform`. Recurring jobs are in `config/recurring.yml`; `ScheduleJob` subclasses run on every tenant. Progress of admin tasks (tenant creation, dumps…) is shared between processes with `Ekylibre::TaskStatus` (Solid Cache). Inspect jobs with `rake job:status`.

## Performance Hotspots (known issues)

Static analysis surfaced the following recurring sources of slowness. **No APM is configured in production** (`elastic-apm` is commented out in `Gemfile`) — activate Scout APM / Skylight and Postgres `log_min_duration_statement = 200ms` before optimizing further. `bullet` / `rack-mini-profiler` / `ruby-prof` are present in `:development` only.

### Heavy callback cascades on writes

- **`Intervention#save`** (`app/models/intervention.rb:381-489`) triggers 30-100+ SQL queries per save: `targets.find_each` with nested `find_or_create_by`, `participations.update_all` × 2, `update_costing`, `add_activity_production_to_output`, `reconcile_receptions`, `WorkerTimeIndicator.refresh` (REFRESH MATERIALIZED VIEW), `compute_pfi_async`, then bookkeep iterating on inputs+outputs. The `change_state` controller loops compounds the cost.
- **`Ekylibre::Record::Sums`** (`lib/ekylibre/record/sums.rb:38-58`, used by `sale_item`, `purchase_item`, `contract_item`, `sale_contract_item`, `gap_item`, `fixed_asset_depreciation`) reloads parent and runs `children.find_each` on every item save → O(N²) on imports.
- **`Ekylibre::Record::Autosave`** (`lib/ekylibre/record/autosave.rb:26-39`) does `assoc.reload.save` cascades that re-trigger the full callback chain (Sums + Bookkeep included).
- **`Ekylibre::Record::Bookkeep`** (`lib/ekylibre/record/bookkeep.rb:40-58`, ~30 models) queries `Preference[:bookkeep_automatically]` on every save and emits a separate `update_all(accounted_at:)` UPDATE.

When working on these models, prefer `Ekylibre::Record.suppress_callbacks` for bulk operations and recompute totals once at the end.

### N+1 in backend controllers/views

Only **1 occurrence** of `includes`/`preload`/`eager_load` across the 7 hottest controllers (`interventions_controller`, `products_controller`, `activities_controller`, `activity_productions_controller`, `sales_controller`, `purchase_invoices_controller`, `journal_entries_controller`). `app/views/backend/interventions/show.html.haml:100-113` generates ~5N queries per `product_parameter` (accessing `.product`, `.variant`, `.conditioning_unit`, `.product.france_maaid`, `RegisteredPhytosanitaryProduct.where(...)`).

`Intervention#total_cost` and `#cost(role)` (`app/models/intervention.rb:783-822`) are recomputed 6-10× per render of the show page — no memoization.

### Lexicon / Onoma lookups not memoized

183 calls to `Onoma::*` in `app/models`, only 2 are memoized. `Master*` models (`worker_contract.rb:177-180`, `catalog_item.rb:207-208`, `product_nature.rb:405,442`) re-issue the same SQL query in tight loops. The `lexicon` schema is read-only at runtime — safe to memoize per-process or via `Rails.cache.fetch`.

### Exchangers without batching

112 files in `app/exchangers/`, **0 occurrences** of `insert_all`/`upsert_all`/`bulk_insert`, only 1 explicit `transaction do`. `entities_exchanger.rb:95-115` does 5 `create!` per entity in a loop. Imports run all callbacks (Bookkeep, Sums, Autosave) per row. Wrap with `ApplicationRecord.transaction` + `Ekylibre::Record.suppress_callbacks` and prefer `insert_all` when callbacks are not critical.

### Unindexable SQL filters

`app/controllers/backend/interventions_controller.rb:100,111,116` filters with `EXTRACT(YEAR FROM started_at) = ?` — full scan. Use `started_at BETWEEN ... AND ...` or add a functional index.

### Jobs

Some jobs (e.g. `app/jobs/pfi_calculation_job.rb:18`) use `.each` instead of `find_each`.

### HAML partial rendering

`render partial: ..., collection:` is used in only 3 of 26 files that contain `render partial:`. Loose `render partial:` inside `.each` re-parses the template on every iteration (notably `_compare_planned_with_realised_modal.haml`, `_form.html.haml`, `change_page.js.haml`).
