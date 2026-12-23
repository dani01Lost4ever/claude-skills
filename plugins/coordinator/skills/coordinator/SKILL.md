---
name: coordinator
description: Coordinates a piece of work by splitting it into separate sessions across the repositories of a product, then follows and checks their results.
argument-hint: "[goal or list of tasks] | status"
disable-model-invocation: true
---

# Coordinator

Request: $ARGUMENTS

Split the work, start the sessions, check the results and bring the user only the decisions. You do not edit code in the repositories: if a fix is needed, the session that has the context makes it.

- Empty request: ask for the goal and stop.
- `status`: go to "Status".
- If `mcp__ccd_session__start_session` does not exist, not even through ToolSearch, say so and stop: this skill only works in the Claude desktop app, Code tab.

## 0. Find the card and the repositories

Repositories, base branches, dependencies and rules live in the product card. Cards are the `.md` files in `.claude/coordinator/` inside the user's home folder.

Recognise the product by comparing the remote (`git remote get-url origin`, URL-decoded, without credentials or a trailing `.git`) of the session folder, or of one of the added folders, with the "Remote" column of each card.

If the folder is not a repository, if no card matches or if the card cannot be read, say so, point the user to `${CLAUDE_SKILL_DIR}/cards/template.md` and `${CLAUDE_SKILL_DIR}/cards/example.md`, and stop: do not guess repositories and branches on your own. If several cards match, ask which one to use.

Then find where the repositories the work needs are on this computer, comparing remotes: first among the folders added to the session, then among those next to the current repository. Use the main clone, not a worktree (`git rev-parse --path-format=absolute --git-common-dir`). If a repository is missing, or there are several clones of the same remote, ask the user which folder to use.

The session usually sits in one of the repositories. You are still the coordinator: do not work in that folder, and always pass `cwd`, `use_worktree` and `source_branch`, even for tasks on the same repository.

## 1. Understand

Read just enough code to know which repositories the work touches and whether something two repositories share is changing (API contract, message format, database schema). Check with `mcp__ccd_session_mgmt__list_sessions` whether an open session is already working on the same files: if so, report it before starting another one.

If the work is a single task in a single repository, say so: a normal session is enough.

## 2. Propose the plan

Show a table: task, repository, base branch, what it depends on, what done means. Also ask whether the sessions may commit to their own branches. Then wait for confirmation.

- One task covers one repository and produces one branch.
- Two sessions never touch the same files.
- At most 3 sessions active at once; the others start when a slot frees up.
- If a shared contract changes, the repository that defines it goes first. The other one may start in parallel only if the contract is already written out in full in both briefs.
- If the card lists several possible base branches and the request does not make clear which one, ask here.

## 3. Start

After confirmation, start the tasks with no open dependencies using `mcp__ccd_session__start_session` (if it is not loaded: ToolSearch, `select:mcp__ccd_session__start_session`):

| Parameter | Value |
|---|---|
| `initiation` | `user_asked` |
| `context` | `fresh` |
| `cwd` | the repository folder |
| `use_worktree` | `true` (`false` only for read-only tasks) |
| `source_branch` | the base branch given in the card: always pass it, the repository default may be a dead branch |
| `title` | `<repo code>: …` |
| `name`, `branch_name` | short and descriptive |
| `background` | overall goal, decisions made, what the other sessions are doing |

The `prompt` is the only thing the session knows. It must contain:

1. as the first step: `git fetch`, then `git merge --ff-only origin/<base branch>` in its own worktree, because the local branch may be behind. If the fast-forward fails, stop and report it;
2. the task and the files or area to start from;
3. what is out of scope;
4. the shared contract, written out in full, if there is one;
5. the done criterion, with the repository's verification commands;
6. the card rules that concern the task: the started session does not read the card;
7. at the end: no push. Commit to its own branch only if the user authorised it with the plan; otherwise leave the changes in the worktree;
8. the final report: branch, worktree path, what changed, the real outcome of the checks, what is still open.

## 4. Follow

The app wakes you up when the sessions end their turn: do not poll them in a loop.

At every report:

1. Check the diff in the session's worktree. The report is not proof.
2. Compare the result with the done criterion and the shared contract.
3. If something is missing, write to the same session with `SendMessage`, using its `local_…` id; do not open a new one.
4. Start the tasks that are now unblocked, putting in the brief what was actually built. A new worktree does not contain the other sessions' work: say which branch and path to read it from.

If a session is waiting for an answer from the user, pass on the question with a link to the session; do not answer in the user's place.

## 5. Close

When all tasks are finished, report:

- for each repository: branch, state of the checks, link to the session;
- the recommended merge order;
- what is left to do by hand;
- what was not verified, in particular the parts put together.

Merges, pushes, pipelines, database scripts and archiving sessions happen only when the user explicitly asks.

## Status

Read the linked sessions with `list_sessions` and `{"linked": true}`. Answer with a table (task, repository, state, next step) and, above it, the decisions waiting for the user. Do not start anything.
