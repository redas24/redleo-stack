# Redas23 NetSec Tools

Network, security and Linux calculators for **tools.redas23.com**. One Cloudflare Worker serves both the React page and a small Hono API. Nothing runs on the VPS.

| Section | Tool | Address | What it does |
|---|---|---|---|
| Network | IPv4 subnet | `/#subnet` | Ranges, masks, wildcard, class and binary |
| Network | IPv6 subnet | `/#ipv6` | Network, last address and size of a prefix |
| Network | VLSM planner | `/#vlsm` | Splits one network into subnets of different sizes |
| Network | Port reference | `/#ports` | Searchable list of common ports with security notes |
| Network | Transfer time | `/#transfer` | File size and link speed, minus protocol overhead |
| Security | Password strength | `/#password` | Entropy and crack time for three attack speeds |
| Security | Hash generator | `/#hash` | MD5, SHA-1, SHA-256 and SHA-512 |
| Security | Base64 and hex | `/#encode` | Text to Base64 or hex, and back |
| Linux | Permissions (chmod) | `/#chmod` | Checkboxes, octal and symbolic modes in sync, plus a ready `chmod` command |
| Linux | Umask | `/#umask` | Permissions that new files and directories get |
| Linux | Cron schedule | `/#cron` | Explains a schedule, shows the next runs, writes the crontab line |
| My results | Saved | `/#saved` | Results kept in this browser |

To add a tool, write its component and add one line to `SECTIONS` in `src/App.tsx`.

Every calculation runs in the visitor's browser, so passwords and text are never sent to a server. The API offers hashing and port search for scripts.

## Saving and sending a result

Under each result there are buttons:

- **Save** keeps it on the Saved page, in this browser's `localStorage`. It is not uploaded, so it does not appear on your other devices.
- **Email** opens your mail app or Gmail with the email already written. You add the address and press Send.
- **Phone** shows a QR code. Scan it and the same calculation opens on the phone. If the device has a share menu, there is a Share button too.
- **Download** gives you a text file.
- **Copy link** copies an address that holds the inputs, for example `/#subnet?ip=10.0.0.1%2F24`.

The site has no accounts and sends no email itself. A public page that emails any address you type would soon be used for spam.

Privacy rules in the code:
- Inputs in a link come after `#`. Browsers do not send that part to the server.
- The hash tool saves and sends only the hashes, never the original text.
- The password tool has no Save or Send buttons.

When you test with `npm run dev`, the QR code points to `localhost`, which your phone cannot open. Test the QR code on the live site.

## How it fits together

```
Browser ──► tools.redas23.com (Cloudflare)
              ├── /            static files: the built React page
              └── /api/*       the Worker: Hono code in src/index.ts
                    GET  /api/health
                    GET  /api/ports?q=ssh
                    POST /api/hash      {"text":"hello"}
```

## Files

```
netsec-tools/
├── wrangler.jsonc        # Cloudflare settings: name, domain, static files
├── vite.config.ts        # build: React + Tailwind + Cloudflare plugins
├── vitest.config.ts      # test settings
├── tsconfig.json         # TypeScript rules
├── package.json          # scripts and dependencies
├── index.html            # the page React loads into
├── public/
│   ├── _headers          # security headers (CSP and others)
│   └── favicon.svg
├── src/
│   ├── index.ts          # backend: Hono API (the Worker)
│   ├── main.tsx          # frontend start
│   ├── App.tsx           # sections and tools in the menu, header, footer
│   ├── index.css         # colours (Gruvbox Dark, same as redas23.com)
│   ├── components/       # one file per tool, plus shared buttons and toasts
│   └── lib/              # the maths, with no page code, so it is easy to test
└── tests/tools.test.ts   # checks the maths and the API
```

## Run it on your computer

You need Node.js 22 or newer (`node --version`).

```sh
cd ~/redleo-stack/netsec-tools
npm install
npm run dev
```

- `npm install` downloads the libraries listed in `package.json` into `node_modules/` (not in git).
- `npm run dev` starts a local copy, normally at http://localhost:5173. It runs the Worker code in the same engine Cloudflare uses, and the page reloads when you save a file. Stop it with Ctrl+C.

`npm test` runs the checks. `npm run preview` shows the final build instead of the development one.

## Deploy it to Cloudflare

### Step 1: Log in (once)

```sh
npx wrangler login
npx wrangler whoami
```

Your browser opens and Cloudflare asks for permission. Click **Allow**. This stores a login token on your computer, outside the repo. `whoami` shows which account you are using. It must be the one that holds the redas23.com zone, because the next step creates a DNS record there.

### Step 2: Deploy

```sh
npm run deploy
```

This runs the tests, builds the app and then runs `wrangler deploy`. If a test or the build fails, nothing is uploaded.

If you want to run `npx wrangler deploy` yourself, run `npm run build` first. Wrangler uploads the last build, so without a new build you would publish old code.

### Step 3: The subdomain

You do not need to add anything in the DNS page. This line in `wrangler.jsonc` does it:

```jsonc
"routes": [{ "pattern": "tools.redas23.com", "custom_domain": true }]
```

`custom_domain` means the Worker **is** the server for that name. Cloudflare creates the DNS record and the HTTPS certificate on the first deploy. The certificate can take a few minutes. The rest of redas23.com still goes to the VPS.

### Step 4: Check it

```sh
curl https://tools.redas23.com/api/health
```

You should see `{"ok":true,"service":"redas23-netsec-tools"}`. Then open https://tools.redas23.com.

## If something goes wrong

| What you see | Why | Fix |
|---|---|---|
| `Unsupported engine` or a syntax error on install | Node.js is too old | Install Node.js 22 or newer |
| `Not logged in` or `Authentication error` | The login is missing or expired | `npx wrangler login` |
| An error about the zone or the custom domain | You are logged in to an account that does not hold redas23.com, or a DNS record named `tools` already exists | Check `npx wrangler whoami`, and look for `tools` in the DNS page |
| `address already in use` on `npm run dev` | Another copy is still running | Stop it with Ctrl+C in its terminal |
| The page works but HTTPS fails at first | The certificate is still being made | Wait a few minutes |

To undo a bad deploy, run `npx wrangler rollback`. It puts the previous version back.

## Use a path instead of a subdomain

`redas23.com/tools` is possible, but the page expects to live at the top of its own address. You would also need `base: "/tools/"` in `vite.config.ts`, the API moved under `/tools/api`, and a route in place of the custom domain. The subdomain is simpler and keeps this app apart from the main site.

## Start a project like this from zero

This app is already set up. For a new one, Cloudflare's template has the same parts (Vite, React, Hono, Wrangler):

```sh
npm create cloudflare@latest -- my-app --template=cloudflare/templates/vite-react-template
cd my-app
npm install -D tailwindcss @tailwindcss/vite
```

Then add `tailwindcss()` to the plugins in `vite.config.ts` and put `@import "tailwindcss";` at the top of the CSS file. In the template, the API is in `src/worker/` and the page is in `src/react-app/`.

Keep `@cloudflare/vite-plugin` on version 1. Version 2 deploys with Cloudflare's newer `cf` tool, and `wrangler deploy` does not work with it.
