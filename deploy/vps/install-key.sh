#!/usr/bin/env bash
# Install exactly one public key for a new site's unprivileged deployment account.
set -euo pipefail
[[ $EUID -eq 0 ]] || { echo 'Run with sudo.' >&2; exit 1; }
site=${1:-}
public_key_file=${2:-}
[[ "$site" == faghihyar || "$site" == araz ]] || { echo 'Site must be faghihyar or araz.' >&2; exit 2; }
[[ -f "$public_key_file" ]] || { echo 'Provide a PUBLIC .pub key file.' >&2; exit 2; }
[[ $(wc -l < "$public_key_file") -le 1 ]] || { echo 'Expected one public key.' >&2; exit 2; }
read -r key_type key_body key_comment < "$public_key_file"
[[ "$key_type" == ssh-ed25519 && -n "$key_body" ]] || { echo 'Expected an Ed25519 public key without options.' >&2; exit 2; }
ssh-keygen -lf "$public_key_file"
base=/srv/$site
account=$site-deploy
[[ -d "$base" && ! -L "$base" && -f "$base/.site-id" && $(cat "$base/.site-id") == "$site" ]] || exit 1
[[ -d "$base/.ssh" && ! -L "$base/.ssh" ]] || exit 1
[[ $(stat -c %u "$base/.ssh") == "$(id -u "$account")" ]] || exit 1
keys=$base/.ssh/authorized_keys
[[ ! -L "$keys" ]] || exit 1
if [[ -e "$keys" ]]; then
  [[ -f "$keys" && $(stat -c %u "$keys") == "$(id -u "$account")" ]] || exit 1
fi
# restrict disables forwarding, agent forwarding, PTY and user rc while allowing SCP/SSH commands.
if [[ ! -f "$keys" ]] || ! grep -Fq -- "$key_body" "$keys"; then
  printf 'restrict %s %s %s\n' "$key_type" "$key_body" "github-$site" >> "$keys"
fi
chown "$account:$account" "$keys"
chmod 0600 "$keys"
echo "Public key installed for $account; no sudo access granted."
