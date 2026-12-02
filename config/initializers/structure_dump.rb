# frozen_string_literal: true

# The shared `lexicon` schema is built by `rake lexicon:load` from the Lexicon
# packages (its expected tables are in db/lexicon_structure.sql): dumping it
# in db/structure.sql would record the tables of whatever packages are loaded
# on the machine that runs the migrations.
ActiveRecord::Tasks::DatabaseTasks.structure_dump_flags = ['--exclude-schema=lexicon', '--exclude-schema=lexicon__*']
