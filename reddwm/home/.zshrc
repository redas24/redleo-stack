# Minimal zsh config for reddwm.
HISTFILE=~/.zsh_history
HISTSIZE=5000
SAVEHIST=5000
setopt APPEND_HISTORY HIST_IGNORE_DUPS SHARE_HISTORY

autoload -Uz compinit && compinit

PROMPT='%F{cyan}%n@%m%f %F{yellow}%~%f %# '
