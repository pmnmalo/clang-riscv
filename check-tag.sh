#!/bin/bash
# A version's tag checked before its build (.github/workflows/build.yml): ./check-tag.sh v22.1.0-2, in a clone with main's
# history. The tag is v and the changelog's latest version, its commit (HEAD) is on main, and npm has no such version.
set -euo pipefail
cd "$(dirname "$0")"
stop() { echo "::error::$1"; exit 1; }

tag="${1:?the tag}"
version="${tag#v}"
latest="$(awk '/^## /{ print $2; exit }' CHANGELOG.md)"
[ "$tag" = "v$latest" ] || stop "the tag $tag is not v and CHANGELOG.md's latest version, $latest"
git merge-base --is-ancestor HEAD origin/main || stop "the tag $tag is on a commit that is not on main"
code="$(curl -sS --retry 3 -o /dev/null -w '%{http_code}' "https://registry.npmjs.org/@silinx%2fclang-riscv/$version")"
case "$code" in
  404) echo "$tag: CHANGELOG.md's latest version, on main, not on npm yet" ;;
  200) stop "@silinx/clang-riscv $version is on npm already: a version is published once (a new one goes at the top of CHANGELOG.md)" ;;
  *) stop "npm's registry answered $code for @silinx/clang-riscv $version: not known whether it is there" ;;
esac
