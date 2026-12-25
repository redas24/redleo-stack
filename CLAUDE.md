# redleo-stack: how Claude works in this repo

This repo holds redas23.com (the website), the content and product files, and the AI agents that run on the VPS. The owner is learning as they build. Explain each step: what it does, why it is needed, and what to do if it fails.

## Language
- Answer in the language the owner writes in (English or Polish).
- Keep explanations short and in plain words. Define any technical term the first time it appears.

## Specialist agents (in `.claude/agents/`)
Claude delegates to the right agent automatically, or the owner can name one ("use the SEO Specialist on the homepage").

| Agent | Use it for |
|---|---|
| Agents Orchestrator | Big tasks with several steps. Plans the order and hands work to the others. |
| Frontend Developer | Pages, HTML, CSS, layout and performance of redas23.com |
| DevOps Automator | VPS setup, Docker, deployments, CI/CD, cron jobs, backups |
| Application Security Engineer | Security review: secrets in code, server and web headers, access rules |
| Technical Writer | Guides, README files, documentation, tutorials |
| Content Creator | Social posts, video scripts, product descriptions and launch copy |
| SEO Specialist | Titles, meta tags, sitemap, keyword use on the site |
| Reality Checker | Final check before anything is called "done". Default verdict is NEEDS WORK until there is proof. |
| AI Engineer, Backend Architect, Data Engineer, Prompt Engineer, Design Image Prompt Engineer | Building and tuning the AI agents, APIs, data pipelines, prompts and image prompts |

## Handoff workflow
Multi-agent work follows this chain: **Architect or Orchestrator -> Developer -> Security -> Reality Checker**.

1. The Orchestrator writes the plan: goal, steps, which agent does each step, and what "done" means.
2. Each agent does its step and writes a short handoff note in `docs/handoffs/YYYY-MM-DD-<topic>.md` with these headings:
   - **Goal**
   - **Done**
   - **Files changed**
   - **Open questions**
   - **Next agent**
3. The next agent reads the note before starting. It does not guess what the previous agent did.
4. The Reality Checker checks the result against the goal. It states NEEDS WORK or READY, with the evidence for the verdict.

## Plan before risky work
Before any of these, show a short plan (steps, files touched, how to undo) and wait for the owner's yes:
- deleting or overwriting files, or large refactors
- server changes on the VPS, firewall, DNS, or deployments
- publishing or posting anything publicly (site, social media, Gumroad)
- anything involving payments, emails to customers, or a Gumroad product

If the request is unclear, ask one or two short clarifying questions before starting.

## Git rules
- Make changes in the working tree. Do not commit or push unless the owner asks.
- Open changes through a pull request, so the owner can review them first.

## Learning mode (default for this owner)
- For each step, say what it does and why we need it before running it.
- Where it is safe, give the command for the owner to run first, and explain each part of the command.
- When something fails, explain what the error means, why it happened, and how the fix solves it.
- Do not run commands that change the VPS or system settings without a plan and a yes.
