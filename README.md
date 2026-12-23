# claude-skills

Skills for [Claude Code](https://claude.com/claude-code), packaged as a plugin marketplace.

| Plugin | What it does | Where it runs |
|---|---|---|
| [`coordinator`](#coordinator) | Splits a piece of work into separate sessions across the repositories of a product, then checks the results | Claude desktop app, Code tab |

## coordinator

Some changes don't fit in one repository. A new field starts in the backend, moves through a message queue and ends up in the frontend: three repositories, three branches, and an order to respect.

`coordinator` turns one Claude Code session into the lead for that work. It reads the code, proposes a plan and, once you confirm, starts one real session per task, each in its own git worktree. When a session reports back, the coordinator checks the diff before believing it. You only get the decisions.

```mermaid
flowchart TD
    U([You]) -->|goal| C[Coordinator]
    K[(Product card)] -->|repos, branches, rules| C
    C -->|plan| U
    U -->|confirmation| C
    C -->|brief| A[Session: backend]
    C -->|brief| B[Session: worker]
    A -->|report + diff| C
    B -->|report + diff| C
    C -->|starts once the backend is checked| W[Session: frontend]
    W -->|report + diff| C
    C -->|merge order, open points| U
```

### Install

In Claude Code:

```
/plugin marketplace add dani01Lost4ever/claude-skills
/plugin install coordinator@dani-skills
```

The plugin needs the Code tab of the Claude desktop app, because it relies on the app's tools for starting and following sessions. In the terminal it says so and stops.

### Write a product card

The coordinator does not guess which repositories belong together or which branch is the live one. It reads that from a **card**: a Markdown file in `.claude/coordinator/` inside your home folder, one per product.

1. Create the folder `~/.claude/coordinator/` (on Windows, `%USERPROFILE%\.claude\coordinator\`).
2. Copy [`template.md`](plugins/coordinator/skills/coordinator/cards/template.md) into it and name it after your product, for example `my-product.md`.
3. Fill it in. [`example.md`](plugins/coordinator/skills/coordinator/cards/example.md) shows a complete card for a made-up shop.

A card holds:

- **Repositories:** a short code, the git remote and the base branch of each one. The remote is how the coordinator recognises the product, so your clones can live anywhere on disk.
- **Dependencies:** what the repositories share, and which one changes first.
- **How to split the work:** the areas that can move in parallel, and the files only one session may touch.
- **Rules:** the check commands, and what a session must never do.

Cards stay on your computer, outside this repository and outside the plugin. Updating the plugin does not touch them.

### Use it

Open a session in any repository of the product and type:

```
/coordinator:coordinator add a delivery note field to orders, from the API to the checkout page
```

You can come back to it at any time:

```
/coordinator:coordinator status
```

The skill only runs when you type it: Claude never starts it on its own.

### What happens

1. **Find.** It matches the git remote with a card and locates the other repositories: first among the folders added to the session, then next to the current one.
2. **Understand.** It reads enough code to see which repositories are involved and whether a shared contract changes. If one normal session is enough, it tells you.
3. **Plan.** You get a table with task, repository, base branch, dependencies and what "done" means. Nothing starts until you confirm.
4. **Start.** Each session gets a self-contained brief: the task, what is out of scope, the shared contract in full, the checks to run.
5. **Follow.** It compares every result with the brief. If something is missing, it goes back to the same session, which still has the context.
6. **Close.** You get the branches, the state of the checks, a recommended merge order and what nobody has verified yet.

### Ground rules

- One task, one repository, one branch. Two sessions never touch the same files.
- At most three sessions run at once.
- The coordinator does not edit code. Fixes go to the session that wrote it.
- Sessions never push, and commit only if you allowed it with the plan.
- Merges, pushes, pipelines and database scripts wait for your explicit request.

These rules are instructions to the model, not technical locks. Keep your usual branch protection and permission settings in place.

## Repository layout

```
.claude-plugin/marketplace.json      the marketplace
plugins/coordinator/
  .claude-plugin/plugin.json         the plugin
  skills/coordinator/SKILL.md        the skill
  skills/coordinator/cards/          card template and example
```

## License

[MIT](LICENSE)
