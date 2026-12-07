#!/bin/sh
set -e

run_dev() {
  pnpm nuxt prepare
  exec pnpm dev --host 0.0.0.0 --port 3000
}

if [ "$(id -u)" = "0" ]; then
  uid=$(stat -c '%u' /app)
  gid=$(stat -c '%g' /app)
  if [ "$uid" != "0" ]; then
    for path in /app/.nuxt /app/.output /app/.pnpm-store; do
      if [ -e "$path" ]; then
        chown -R "$uid:$gid" "$path"
      fi
    done
    if [ -e /app/node_modules ] && [ "$(stat -c '%u' /app/node_modules)" != "$uid" ]; then
      chown -R "$uid:$gid" /app/node_modules
    fi
    exec su-exec "$uid:$gid" sh -c 'pnpm nuxt prepare && exec pnpm dev --host 0.0.0.0 --port 3000'
  fi
fi

run_dev
