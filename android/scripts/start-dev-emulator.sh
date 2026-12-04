#!/usr/bin/env bash
set -euo pipefail
# Reuse a running AVD; otherwise cold boot its current userdata without restoring old app/session state.
sentri_sdk="${ANDROID_SDK_ROOT:-${ANDROID_HOME:-$HOME/Library/Android/sdk}}"
sentri_avd="${SENTRI_AVD:-Sentri_Dev_API_36}"
sentri_adb="$sentri_sdk/platform-tools/adb"
sentri_emulator="$sentri_sdk/emulator/emulator"
if [[ ! -x "$sentri_adb" || ! -x "$sentri_emulator" ]]; then
  echo 'Android SDK tools not found; set ANDROID_SDK_ROOT.' >&2
  exit 1
fi
while read -r sentri_serial sentri_state; do
  [[ "$sentri_serial" == emulator-* && "$sentri_state" == device ]] || continue
  sentri_running_name="$("$sentri_adb" -s "$sentri_serial" emu avd name 2>/dev/null | tr -d '\r' | sed '/^OK$/d')"
  if [[ "$sentri_running_name" == "$sentri_avd" ]]; then
    echo "Reusing $sentri_avd ($sentri_serial)."
    exit 0
  fi
done < <("$sentri_adb" devices | tail -n +2)
exec "$sentri_emulator" -avd "$sentri_avd" -no-snapshot-load -no-snapshot-save -no-boot-anim -no-audio
