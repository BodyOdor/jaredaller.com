#!/usr/bin/env bash
# Copy the static pages and the built Sunday School app into _site/.
# The root index.html is copied unchanged so the folio can be swapped later.
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
site="$root/_site"
dist="$root/sundayschool-app/dist"

if [[ ! -f "$dist/index.html" ]]; then
  echo "Missing $dist/index.html. From sundayschool-app/, run: npm run build" >&2
  exit 1
fi

rm -rf "$site"
mkdir -p "$site/church-map" "$site/sundayschool"

cp "$root/index.html" "$root/CNAME" "$root/.nojekyll" "$root/404.html" "$site/"
cp -a "$root/church-map/." "$site/church-map/"
cp -a "$dist/." "$site/sundayschool/"

# The app must not publish its own domain file over the site CNAME.
if [[ -e "$site/sundayschool/CNAME" ]]; then
  echo "sundayschool/CNAME would fight the site domain. Remove it from the app's public/ folder." >&2
  exit 1
fi

grep -q '^jaredaller.com$' "$site/CNAME"
grep -q '/sundayschool/assets/' "$site/sundayschool/index.html"
grep -q '/sundayschool/favicon.svg' "$site/sundayschool/index.html"

if grep -Eq '(src|href)="/assets/' "$site/sundayschool/index.html"; then
  echo "Built asset URLs are missing the /sundayschool/ prefix." >&2
  exit 1
fi

cmp -s "$root/index.html" "$site/index.html"
cmp -s "$root/church-map/index.html" "$site/church-map/index.html"

echo "Assembled $site"
