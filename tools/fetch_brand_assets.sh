#!/usr/bin/env bash
# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
# fetch_brand_assets.sh - download the official Leapfrog logo files into assets/img/.
#
# Run it from your own terminal (your normal network), from the repo folder:
#   bash tools/fetch_brand_assets.sh
# Then rebuild: node tools/build.mjs
#
# It fetches the logo from www.lftechnology.com, then crawls the home page and
# brand.lftechnology.com for any logo and icon files (svg, png, ico) and saves
# them too, so you can pick a different one later without another trip.
set -u
cd "$(dirname "$0")/.."
IMG=assets/img
mkdir -p "$IMG/brand"
UA="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36"

get() {  # get URL FILE: download, and keep the file only if it looks like an image
  if curl -fsSL -A "$UA" -o "$2.tmp" "$1"; then
    if file -b "$2.tmp" | grep -qiE 'svg|png|icon|image|xml'; then
      mv "$2.tmp" "$2"; echo "  saved $2  <- $1"; return 0
    fi
    echo "  skipped (not an image): $1"
  else
    echo "  failed: $1"
  fi
  rm -f "$2.tmp"; return 1
}

echo "1. The site logo"
get "https://www.lftechnology.com/images/lf-logo.svg" "$IMG/lf-logo.svg"

echo "2. Crawling for other logo and icon files"
for page in https://www.lftechnology.com/ https://brand.lftechnology.com/ https://brand.lftechnology.com/logo; do
  html=$(curl -fsSL -A "$UA" "$page" 2>/dev/null) || { echo "  could not open $page"; continue; }
  host=$(echo "$page" | sed -E 's#(https?://[^/]+).*#\1#')
  echo "$html" | grep -oiE '(href|src|content)="[^"]+\.(svg|png|ico)(\?[^"]*)?"' | sed -E 's/^[a-z]+="//I; s/"$//' |
    grep -iE 'logo|icon|favicon|leapfrog|lf-' | sort -u | while read -r u; do
      case "$u" in http*) url="$u" ;; //*) url="https:$u" ;; /*) url="$host$u" ;; *) url="$host/$u" ;; esac
      name=$(basename "${url%%\?*}")
      get "$url" "$IMG/brand/$name"
    done
done

# The header is dark: the build prefers the version for dark backgrounds
# (white wordmark, green mark), which the site serves as white-lf-logo.svg.
[ -f "$IMG/brand/white-lf-logo.svg" ] && cp "$IMG/brand/white-lf-logo.svg" "$IMG/lf-logo-white.svg" && echo "  copied brand/white-lf-logo.svg to $IMG/lf-logo-white.svg"

# The build also looks for these names. Fill them from the crawl if they turned up.
for want in leapfrog-fl-lg.svg leapfrog-ic-sq.svg; do
  [ -f "$IMG/$want" ] || { [ -f "$IMG/brand/$want" ] && cp "$IMG/brand/$want" "$IMG/$want" && echo "  copied brand/$want to $IMG/$want"; }
done

echo
echo "Done. In $IMG:"
ls -la "$IMG" "$IMG/brand" 2>/dev/null
echo
echo "Next: node tools/build.mjs"
