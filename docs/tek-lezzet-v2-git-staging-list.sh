#!/usr/bin/env bash
# V2 commit öncesi önerilen staging (secret / kazara asset hariç). Çalıştırmak: bash docs/tek-lezzet-v2-git-staging-list.sh
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

EXCLUDE_REGEX='(Gemini_Generated|teklezzet-logo \(1\)\.webp|\.env\.local$|\.env$)'

echo "# Önerilen: git add aşaması (bu script commit yapmaz)"
echo ""

while IFS= read -r path; do
  [[ -z "$path" ]] && continue
  [[ "$path" =~ $EXCLUDE_REGEX ]] && continue
  echo "git add -- $(printf '%q' "$path")"
done < <(git status --porcelain | awk '{print substr($0, 4)}')

echo ""
echo "# Bilinçli olarak EKLENMEYEN (dosya diskte kalır):"
git status --porcelain | awk '{print substr($0, 4)}' | grep -E "$EXCLUDE_REGEX" || true