#!/bin/sh
# reddwm X session: keyboard, background, a tiny status bar, then dwm.
# Started by ~/.zprofile on tty1 via startx.

# Keyboard layout. Change to "us", "de", ... or "pl,us" (switch with Alt+Shift
# if you add an xkb option).
setxkbmap -layout "${REDDWM_KBD:-pl}"

# Plain dark background.
xsetroot -solid '#222222'

status() {
	bat=""
	if [ -r /sys/class/power_supply/BAT0/capacity ]; then
		bat=" | bat $(cat /sys/class/power_supply/BAT0/capacity)%"
	fi
	printf ' %s%s ' "$(date '+%a %d.%m %H:%M')" "$bat"
}

# Refresh the status text (dwm shows the root window name in its bar).
while true; do
	xsetroot -name "$(status)"
	sleep 30
done &

exec dwm
