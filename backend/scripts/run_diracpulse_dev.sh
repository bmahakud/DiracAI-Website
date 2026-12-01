#!/usr/bin/env bash
set -euo pipefail

host=${1:-}
if [[ -z "$host" ]]; then
  host=$(ip -4 route get 1.1.1.1 2>/dev/null | awk '{for (i=1; i<NF; i++) if ($i=="src") {print $(i+1); exit}}') || true
fi
if [[ ! "$host" =~ ^[0-9]{1,3}(\.[0-9]{1,3}){3}$ || "$host" == "0.0.0.0" ]]; then
  echo "Usage: $0 [development computer's LAN IPv4] [--all-interfaces]" >&2
  exit 2
fi

if [[ $# -gt 2 || ( $# -gt 1 && "${2:-}" != "--all-interfaces" ) ]]; then
  echo "Usage: $0 [development computer's LAN IPv4] [--all-interfaces]" >&2
  exit 2
fi
bind=0.0.0.0
if [[ "$host" == "127.0.0.1" && "${2:-}" != "--all-interfaces" ]]; then
  bind="$host"
fi

cd "$(dirname "$0")/.."
settings_module=${DIRACPULSE_RUN_SETTINGS:-myproject.settings_diracpulse_dev}
case "$settings_module" in
  myproject.settings_diracpulse_dev|myproject.settings) ;;
  *) echo "Unsupported development settings module: $settings_module" >&2; exit 2 ;;
esac
if [[ "$settings_module" == "myproject.settings_diracpulse_dev" && -f .env.diracpulse.local ]]; then
  set -a
  source ./.env.diracpulse.local
  set +a
fi
export DIRACPULSE_ALLOWED_HOSTS="${DIRACPULSE_ALLOWED_HOSTS:-} $host 10.0.2.2"
export DIRACPULSE_DEV_LAN_HOST="$host"
printf 'DiracPulse API on http://%s:8000/api (listen address %s)\n' "$host" "$bind"
exec .venv310/bin/python manage.py runserver "$bind:8000" --settings="$settings_module"
