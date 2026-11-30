#!/usr/bin/env bash
set -e

if [ -z "$SECRET_KEY_BASE" ]; then
  echo "ERROR: SECRET_KEY_BASE is empty."
  echo "Generate one with: openssl rand -hex 64"
  echo "Then add it to docker/prod/.env"
  exit 1
fi

# Creates/loads or migrates the primary, queue, cache and cable databases
echo "==DB PREPARE=="
bundle exec rake db:prepare

DB_URI="postgres://${DB_USERNAME}:${DB_PASSWORD}@${DB_HOST}/${DB_PROD_NAME}"

# Reference data: the small datasets of config/lexicon.yml are loaded from the
# Lexicon package repository, again only when it designates new versions; the
# big geographic ones are read from the Lexicon API (LEXICON_API_URL).
echo "==LEXICON=="
bundle exec rake lexicon:update || echo "Lexicon could not be updated, the loaded data is kept"

echo "==START PUMA=="
rm -f tmp/pids/server.pid
exec bundle exec puma -C config/puma.rb -e production -b tcp://0.0.0.0:3000
