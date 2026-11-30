#!/usr/bin/env bash
set -e

if [ $RAILS_ENV == "development" ]; then
  cp -n docker/dev/.env.dist .env
  bundle config set --local path vendor/bundle
  bundle install
fi

echo "==DB PREPARE=="
bundle exec rake db:prepare

# if args passed
if [[ $# -ge 1 ]]; then
    bash $*
fi

if [ $RAILS_ENV == "production" ]; then
  DB_NAME=$DB_PROD_NAME
elif [ $RAILS_ENV == "development" ]; then
  DB_NAME=$DB_DEV_NAME
else
  DB_NAME=$DB_TEST_NAME
fi

DB_URI="postgres://${DB_USERNAME}:${DB_PASSWORD}@${DB_HOST}/${DB_NAME}"

# Reference data: the small datasets of config/lexicon.yml are loaded from the
# Lexicon package repository, again only when it designates new versions; the
# big geographic ones are read from the Lexicon API (LEXICON_API_URL).
echo "==LEXICON=="
bundle exec rake lexicon:update || echo "Lexicon could not be updated, the loaded data is kept"

if [ $RAILS_ENV == "production" ]; then
   echo "==START PUMA=="
   exec bundle exec puma -C config/puma.rb
fi

if [ $RAILS_ENV == "development" ]; then
   echo "==BUILD THEMES=="
   bundle exec rake dartsass:build
   bundle exec rake dartsass:watch &

   echo "==START RAILS SERVER=="
   rm -f tmp/pids/server.pid
   ./bin/rails s -p 3000 -b '0.0.0.0';
fi
