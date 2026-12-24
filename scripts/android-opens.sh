#!/usr/bin/env bash
# Runs on GitHub: installs the test app on an emulator, opens it, checks it is still running and takes pictures.
set -euo pipefail
adb install -r udupi-darshana-test.apk
adb logcat -c
adb shell am start -W -n in.udupidarshana.app/.MainActivity
sleep 20; adb exec-out screencap -p > phone-home.png
adb shell input swipe 500 1500 500 500 400; sleep 4; adb exec-out screencap -p > phone-scrolled.png
adb shell pidof in.udupidarshana.app
! adb logcat -d | grep -A5 "FATAL EXCEPTION"
