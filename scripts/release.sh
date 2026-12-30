#!/bin/sh
set -eu

version=$(node -p 'require("./package.json").version')
tag="v$version"
package="dittosaur-$version.tgz"

is_on_npm() {
  [ "$(npm view "dittosaur@$version" version --prefer-online 2>/dev/null)" = "$version" ]
}

draft=$(gh release view "$tag" --json isDraft --jq .isDraft 2>/dev/null || echo none)
if [ "$draft" = false ]; then
  echo "$tag is already out"
  exit 0
fi
if [ "$draft" = none ]; then
  gh release create "$tag" --draft --target "$GITHUB_SHA" --title "Dittosaur $version" --notes-file .github/release-notes.md
fi
gh release upload "$tag" bundles/* --clobber

is_on_npm || npm publish "./$package" --access public
tries=0
until is_on_npm; do
  tries=$((tries + 1))
  [ "$tries" -lt 240 ] || { echo "npm does not serve $version yet; run this job again later"; exit 1; }
  sleep 5
done
curl -fsS --retry 5 --retry-all-errors --retry-delay 5 "https://registry.npmjs.org/dittosaur/-/$package" | cmp - "$package"

gh release edit "$tag" --draft=false --latest
echo "$tag is out"
