#!/usr/bin/env bash
# Debian 12: new, private static ingress only. No domain, DB, firewall or app changes.
set -euo pipefail
umask 022
mode=${1:-check}
[[ "$mode" == check || "$mode" == apply ]] || { echo 'Usage: sudo bash bootstrap.sh [check|apply]' >&2; exit 2; }
[[ $EUID -eq 0 ]] || { echo 'Run with sudo.' >&2; exit 1; }
script_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
fail() { echo "STOP: $*" >&2; exit 1; }
for utility in python3 nginx systemctl ss getent useradd groupadd install cmp curl flock; do
  command -v "$utility" >/dev/null || fail "Missing command: $utility (nothing installed automatically)."
done
[[ $(. /etc/os-release; echo "$ID:$VERSION_ID") == debian:12 ]] || fail 'Expected Debian 12.'
python3 -c 'import sys; assert sys.version_info >= (3, 11)'
nginx -t
systemctl is-active --quiet nginx || fail 'Nginx must already be running.'
[[ -d /etc/nginx/conf.d && ! -L /etc/nginx/conf.d ]] || fail 'Unexpected Nginx conf.d path.'
[[ -d /srv && ! -L /srv ]] || fail 'Unexpected /srv path.'
[[ $(stat -c %u /srv) == 0 ]] || fail '/srv must be root-owned.'
[[ ! -L /run/lock/smartcore-sites-bootstrap.lock ]] || fail 'Unexpected lock symlink.'
exec 9>/run/lock/smartcore-sites-bootstrap.lock
flock -n 9 || fail 'Another bootstrap is running.'

# Complete preflight for both sites before creating anything.
for site in faghihyar araz; do
  base=/srv/$site
  account=$site-deploy
  port=4180
  [[ "$site" == araz ]] && port=4181
  config=/etc/nginx/conf.d/$site-preview.conf
  template=$script_dir/nginx/$site-preview.conf
  [[ -f "$template" ]] || fail "Missing bundled template: $template"
  if [[ -e "$base" || -L "$base" ]]; then
    [[ -d "$base" && ! -L "$base" && -f "$base/.site-id" && ! -L "$base/.site-id" ]] || fail "Unmanaged destination: $base"
    [[ $(cat "$base/.site-id") == "$site" ]] || fail "Wrong site marker: $base"
    getent passwd "$account" >/dev/null || fail "Site path exists without expected account: $account"
    [[ $(stat -c %u "$base") == "$(id -u "$account")" ]] || fail "Wrong owner: $base"
    for child in incoming releases .ssh; do
      [[ -d "$base/$child" && ! -L "$base/$child" ]] || fail "Unexpected site directory: $base/$child"
      [[ $(stat -c %u "$base/$child") == "$(id -u "$account")" ]] || fail "Wrong directory owner: $base/$child"
    done
  else
    ! getent passwd "$account" >/dev/null || fail "Account collision: $account"
    ! getent group "$account" >/dev/null || fail "Group collision: $account"
  fi
  if getent passwd "$account" >/dev/null; then
    [[ $(getent passwd "$account" | cut -d: -f6) == "$base" ]] || fail "Wrong account home: $account"
    [[ $(getent passwd "$account" | cut -d: -f7) == /bin/bash ]] || fail "Unexpected account shell: $account"
    [[ $(id -Gn "$account") == "$account" ]] || fail "Account has unexpected extra groups: $account"
  fi
  if [[ -e "$config" || -L "$config" ]]; then
    [[ -f "$config" && ! -L "$config" ]] || fail "Unexpected configuration path: $config"
    cmp -s "$template" "$config" || fail "Existing configuration differs: $config"
    [[ -d "$base" ]] || fail "Nginx configuration exists without site directory: $site"
  else
    [[ -z $(ss -H -lnt "sport = :$port") ]] || fail "Port already occupied: $port"
    if nginx -T 2>&1 | grep -Eq "listen[[:space:]]+([^;[:space:]]*:)?$port([[:space:];])"; then
      fail "Port already configured elsewhere: $port"
    fi
  fi
done
echo 'Preflight passed: faghihyar -> 127.0.0.1:4180; araz -> 127.0.0.1:4181'
[[ "$mode" == apply ]] || { echo 'Check only. Apply with: sudo bash bootstrap.sh apply'; exit 0; }

for site in faghihyar araz; do
  base=/srv/$site
  account=$site-deploy
  if [[ ! -d "$base" ]]; then
    groupadd --system "$account"
    useradd --system --gid "$account" --home-dir "$base" --shell /bin/bash --password '*' "$account"
    install -d -o "$account" -g "$account" -m 0755 "$base" "$base/releases"
    install -d -o "$account" -g "$account" -m 0700 "$base/incoming" "$base/.ssh"
    printf '%s\n' "$site" > "$base/.site-id"
    chmod 0644 "$base/.site-id"
  fi
done

# Roll back only configuration files created by this invocation on reload failure.
# Preserve newly created users/directories for inspection; never delete existing data.
created=()
committed=false
cleanup() {
  if [[ "$committed" != true ]]; then
    for config in "${created[@]}"; do rm -f -- "$config"; done
    echo 'New Nginx files rolled back; site directories/accounts preserved.' >&2
    if nginx -t; then systemctl reload nginx || true; fi
  fi
}
trap cleanup EXIT
for site in faghihyar araz; do
  config=/etc/nginx/conf.d/$site-preview.conf
  if [[ ! -e "$config" ]]; then
    created+=("$config")
    install -o root -g root -m 0644 "$script_dir/nginx/$site-preview.conf" "$config"
  fi
done
if (( ${#created[@]} > 0 )); then
  nginx -t
  systemctl reload nginx
fi
for site in faghihyar araz; do
  port=4180
  [[ "$site" == araz ]] && port=4181
  curl --noproxy '*' --fail --silent --show-error --connect-timeout 3 --max-time 5 \
    "http://127.0.0.1:$port/__infra_health" | \
    python3 -c 'import json,sys; assert json.load(sys.stdin) == {"site":sys.argv[1],"infrastructure":"ready"}' "$site"
done
committed=true
echo 'Infrastructure ready. SSH keys, GitHub settings and first deployment remain to be configured.'
echo 'Existing public domains, application services, databases and firewall were not modified.'
