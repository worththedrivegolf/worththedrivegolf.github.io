# Worth the Drive Golf website: rules for Codex

The public website. **This repository is public and its pages are served as they are committed**, so nothing private goes in it: no notes about people, plans, prices that are not published, keys or internal links.

## Must follow
- A push to `master` publishes the site. Never push or merge to `master` without Josh's word in that session. Use a `codex/<topic>` branch in your own worktree.
- One job has one owner. Claude builds and ships by default; you review and do separate side jobs. Never edit the owner's branch.
- The pages at the top are built. Change `src/` and run `node build.js`, then read the whole diff. Never edit a built page by hand.
- Prices, plans and Founders numbers come from the members platform's data. Never type one in.
- Privacy, rental and software terms are legal text. Change them only when Josh asks for it.
- Leave the "Build site" and Pages workflows as they are. Never add a workflow.
- Never force-push, reset another session's work, or delete without asking.

## Before you stop
Commit, push your `codex/` branch, and tell Josh in a few plain sentences what changed and what you looked at.
