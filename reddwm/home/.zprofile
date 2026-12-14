# Login shell on the first virtual console: start the X session (dwm).
if [ -z "$DISPLAY" ] && [ "$(tty)" = /dev/tty1 ]; then
	exec startx -- -keeptty >/dev/null 2>&1
fi
