#!/bin/bash
set -eu
sha256sum -c deps/freeze.sha256
node tests/core.mjs
node tests/random.mjs
node pilot.mjs
node campaign.mjs
python3 analyze.py
python3 tests/check.py
python3 build.py
if [ "${1:-}" = --browser ];then bash tests/webcheck.sh;fi
