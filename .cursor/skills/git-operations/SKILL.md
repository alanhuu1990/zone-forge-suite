---
name: git-operations
description: Standard git workflow for this repo: commits with [Cursor] prefix, multiline messages via file, and PRs targeting develop. Use when committing, creating branches, opening pull requests, or when the user asks for git or PR help.
---

# Git operations

## When to use

- User asks to commit, create a branch, open a PR, or run git/gh commands.
- User mentions pull request, merge, or develop branch.
- Agent is about to run `git commit`, `gh pr create`, or similar.

## Branch and PR target

- **Default merge target**: `develop`. All pull requests must merge into `develop`, not `main`.
- Create feature branches from `develop` (e.g. `feature/description`, `fix/description`).

## Commits

- **Prefix**: Include `[Cursor] ` in the commit message (and in the PR title when creating from the agent).
- **Multiline messages**: Do not pass a long message on the command line. Write the message to a temporary file, then run `git commit -F <filename>` (or `gh pr create --body-file <filename>` for PR body). Delete the message file after use.

Example flow:

1. Write message to a file, e.g. `_commit_msg.txt`.
2. Run: `git commit -F _commit_msg.txt`.
3. Remove the file: `del _commit_msg.txt` (Windows) or `rm _commit_msg.txt` (Unix).

## PR creation

- Base branch: `develop`.
- Title: Include `[Cursor] ` at the start.
- Use a body file for long descriptions: `gh pr create --base develop --title "..." --body-file <file>` then remove the file.

## Quick checklist

- [ ] Branch created from or rebased on `develop`
- [ ] Commit message starts with `[Cursor] `
- [ ] Multiline message stored in a file and used with `-F`
- [ ] PR targets `develop` and title starts with `[Cursor] `
