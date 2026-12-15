#!/data/data/com.termux/files/usr/bin/bash
# Install only explicit Termux hooks; no device metadata, notification access,
# accessibility, root, clipboard monitoring, or access to other apps.
set -eu
umask 077
BACKEND="$(cd -- "$(dirname -- "$0")/.." && pwd)"
MODE="${1:-share}"
if [ "$MODE" != share ] && [ "$MODE" != managed ]; then
  printf '%s\n' 'Usage: bash scripts/install-android-hooks.sh share|managed' >&2
  exit 2
fi
if [ ! -f "$BACKEND/dist/main.js" ]; then
  printf '%s\n' 'Build and verify the Android backend first.' >&2
  exit 1
fi
command -v node >/dev/null
command -v git >/dev/null
command -v flock >/dev/null
if [ "$MODE" = managed ]; then command -v cloudflared >/dev/null; fi
mkdir -p "$HOME/bin" "$HOME/.termux/boot" "$HOME/.config/vocabmaster"
SHARE="$HOME/bin/termux-url-opener"
BOOT="$HOME/.termux/boot/90-vocabmaster"
# Never replace a hook belonging to another application.
for file in "$SHARE" "$BOOT"; do
  if [ -e "$file" ] || [ -L "$file" ]; then
    if [ ! -f "$file" ] || [ -L "$file" ] || ! grep -q '^# VocabMaster Android runtime hook$' "$file"; then
      printf '%s\n' 'An existing Termux hook must be reviewed before installation; no files changed.' >&2
      exit 1
    fi
  fi
done
# Store only the selected application directory and mode; no secrets in the hooks.
printf '%s\n' "$BACKEND" > "$HOME/.config/vocabmaster/backend-directory"
printf '%s\n' "$MODE" > "$HOME/.config/vocabmaster/tunnel-mode"
cat > "$SHARE" <<'SHARE_HOOK'
#!/data/data/com.termux/files/usr/bin/bash
# VocabMaster Android runtime hook
set -eu
IFS= read -r BACKEND < "$HOME/.config/vocabmaster/backend-directory"
# The Node receiver validates the explicitly shared URL, and the publisher proves
# it reaches the local backend before publishing it. Never execute shared text.
exec node "$BACKEND/scripts/sync-android-runtime.cjs" --set-url "${1:-}"
SHARE_HOOK
cat > "$BOOT" <<'BOOT_HOOK'
#!/data/data/com.termux/files/usr/bin/bash
# VocabMaster Android runtime hook
set -eu
umask 077
IFS= read -r BACKEND < "$HOME/.config/vocabmaster/backend-directory"
IFS= read -r MODE < "$HOME/.config/vocabmaster/tunnel-mode"
cd -- "$BACKEND"
exec 9>"$HOME/.config/vocabmaster/runtime.lock"
flock -n 9 || exit 0
termux-wake-lock >/dev/null 2>&1 || true
trap 'termux-wake-unlock >/dev/null 2>&1 || true' EXIT
if [ "$MODE" = managed ]; then
  npm run start:android -- --managed-tunnel
else
  npm run start:android
fi
BOOT_HOOK
chmod 700 "$SHARE" "$BOOT"
printf '%s\n' 'VocabMaster hooks installed. Start the boot hook once after verification.'
