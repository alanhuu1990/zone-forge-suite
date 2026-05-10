---
description: Commit changes, push to remote, and create a PR targeting develop branch
---

## User Input

```text
$ARGUMENTS
```

You **MUST** consider the user input before proceeding (if not empty).

## Outline

0. **Git Worktree Detection** (CRITICAL - Execute FIRST):
   - Run `.cursor/.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireTasks -IncludeTasks` from repo root to get FEATURE_DIR
   - If FEATURE_DIR exists, check if a worktree exists for this feature:
     - Run `git worktree list` to find worktree path for the feature branch
     - If worktree exists, **CHANGE WORKING DIRECTORY** to the worktree path
     - Verify you're in the worktree by checking `git rev-parse --show-toplevel` matches the worktree path
   - **If no worktree exists**:
     - Check current branch name
     - If on a feature branch, proceed with that branch
     - If on develop/main, halt and ask user to specify the feature branch
   - **CRITICAL**: All git operations (commit, push, PR) MUST happen in the worktree directory if it exists

1. **Verify Git Status**:
   - Run `git status` to check for:
     - Uncommitted changes (modified, added, deleted files)
     - Current branch name
     - Relationship to remote (ahead/behind)
   - **If no changes detected**: Inform user and ask if they want to proceed (may want to create PR for already-committed changes)
   - **If changes detected**: Proceed to step 2

2. **Stage Changes**:
   - Run `git add -A` to stage all changes
   - Verify staged changes with `git status --short`
   - **If user provided arguments**: Interpret as commit message or file patterns
     - If arguments look like a commit message (contains words, sentences), use as commit message
     - If arguments look like file patterns (paths, globs), stage only matching files
   - **If no arguments provided**: Stage all changes

3. **Create Commit Message**:
   - **If user provided commit message in arguments**: Use it directly
   - **If no message provided**: Generate commit message based on:
     - Feature branch name (extract feature number/name)
     - Staged file changes (summarize what was modified)
     - Follow conventional commit format: `[Cursor] <type>: <description>`
     - Include brief summary of changes
   - **Commit message format**:
     ```
     [Cursor] <type>: <short description>

     <detailed description of changes>

     Changes:
     - <change 1>
     - <change 2>
     - ...

     <additional context if needed>
     ```
   - Write commit message to temporary file for `git commit -F`

4. **Commit Changes**:
   - Run `git commit -F <commit_message_file>` to commit with the generated message
   - Verify commit was created with `git log --oneline -1`
   - Remove temporary commit message file
   - **If commit fails**: Report error and halt

5. **Push to Remote**:
   - Get current branch name: `git branch --show-current`
   - Run `git push -u origin <branch_name>` to push branch to remote
   - **If push fails**: Report error and halt
   - **If branch doesn't exist on remote**: The `-u` flag will create it
   - Verify push succeeded

6. **Check for Existing PR**:
   - Run `gh pr list --head <branch_name> --state all` to check if PR already exists
   - **If PR exists**:
     - Display PR number and URL
     - Ask user if they want to update the existing PR or create a new one
     - If update: Inform user PR will be updated with new commits
     - If new: Proceed to step 7 (will create new PR)
   - **If no PR exists**: Proceed to step 7

7. **Create Pull Request**:
   - **Generate PR title**: Based on commit message or branch name
     - Format: `[Cursor] <feature description>`
     - Extract from branch name (e.g., `feature/026-balancing-duration` → `Cell Balancing Duration Tracking`)
   - **Generate PR body**: Based on commit message and changes
     - Include commit message as PR description
     - Add summary of changes
     - Include any relevant context from feature spec if available
   - Run `gh pr create --base develop --title "<title>" --body "<body>"`
   - **If PR creation fails**: Report error and provide manual instructions
   - **If PR created successfully**: Display PR number and URL

8. **Verification**:
   - Confirm PR was created: `gh pr view <pr_number>`
   - Display summary:
     - Branch name
     - Commit hash
     - PR number and URL
     - Target branch (develop)
     - Status (open/merged/closed)

9. **Cleanup**:
   - Remove any temporary files created during the process
   - Report completion status

## Error Handling

- **If not in a git repository**: Halt with error message
- **If no changes to commit**: Ask user if they want to create PR for existing commits
- **If commit fails**: Report specific error and suggest fixes
- **If push fails**: Check network connectivity, authentication, and branch permissions
- **If PR creation fails**: Provide manual PR creation instructions with generated title and body
- **If branch is already merged**: Inform user and suggest deleting the branch/worktree

## Success Criteria

- All changes are committed to the feature branch
- Branch is pushed to remote origin
- PR is created targeting develop branch
- PR is accessible and shows correct information
- User receives PR URL for review

## Notes

- This command assumes the feature has been implemented and tested
- The commit message should be descriptive and follow project conventions
- PR title and body should be clear and informative for reviewers
- If worktree exists, all operations happen in the worktree directory
- The command respects existing PRs and allows updating them if needed

