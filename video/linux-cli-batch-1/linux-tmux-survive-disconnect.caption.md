# Part 2 of 3: tmux, keep the session alive

Video: linux-tmux-survive-disconnect.mp4 (1080x1920, 34 s, silent). Add a TikTok sound when you post.

## Caption (paste into TikTok)
Close SSH and the work keeps running. tmux on my VPS: split panes with Ctrl+b % and Ctrl+b ", detach with Ctrl+b d. More at redas23.com

#tmux #linux #ssh #terminal #cli #devops #oraclecloud #homelab #selfhosted

## On-screen text, in order
1. Close SSH and your work keeps running
2. Start a tmux session on my server
3. Ctrl+b, then %: split left and right
4. Ctrl+b, then ": split top and bottom
5. Ctrl+b, then arrow keys: move between panes
6. Ctrl+b, then d: detach. The session keeps running
7. Disconnect, reconnect, same screen
8. Learn it once. Use it every day.

## Notes
- Ctrl+b is tmux's default prefix key. The commands on screen are: tmux new -s lab, then ssh -t vps 'tmux attach -t lab'.
- Ends on the end card: redas23.com and @reddas24.
