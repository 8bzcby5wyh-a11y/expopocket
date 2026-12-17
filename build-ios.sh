#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
xcodebuild -version
npm ci --no-audit --no-fund
node test.cjs
export CI=1 EXPO_NO_TELEMETRY=1
npx expo prebuild --platform ios --no-install
(cd ios && pod install)
export NODE_ENV=production
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
xcodebuild -workspace ios/PocketPlay.xcworkspace -scheme PocketPlay \
  -configuration Release -sdk iphoneos -destination 'generic/platform=iOS' \
  -derivedDataPath "$work/build" CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO build
app="$work/build/Build/Products/Release-iphoneos/PocketPlay.app"
test -s "$app/PocketPlay"
test -s "$app/main.jsbundle"
mkdir -p output "$work/Payload"
ditto "$app" "$work/Payload/PocketPlay.app"
ditto -c -k --keepParent "$work/Payload" output/PocketPlay-2.2-unsigned.ipa
unzip -tq output/PocketPlay-2.2-unsigned.ipa
