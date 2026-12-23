# claude-skills

Skills and mods for [Claude Code](https://claude.com/claude-code), packaged as a plugin marketplace.

| Plugin | What it does | Where it runs |
|---|---|---|
| [`coordinator`](#coordinator) | Splits a piece of work into separate sessions across the repositories of a product, then checks the results | Claude desktop app, Code tab |
| [`sfondi`](#sfondi) | Animated backgrounds, with a panel to choose them | Claude desktop app |
| [`barra-sessione`](#barra-sessione) | A bar above the prompt with context, usage limits, git, duration and cost | Claude desktop app and terminal |

Add the marketplace once, then install what you want:

```
/plugin marketplace add dani01Lost4ever/claude-skills
/plugin install coordinator@dani-skills
/plugin install sfondi@dani-skills
/plugin install barra-sessione@dani-skills
```

The two mods have an Italian interface and Italian documentation.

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

## sfondi

![Ten animated scenes: Christmas, koi pond, fireplace, black hole, night, Venice lagoon, sakura, rain, northern lights, Earth](docs/sfondi.jpg)

Animated backgrounds behind the conversation. Type `/sfondi` to open the panel, click a preview and it applies at once; the choice stays for your next sessions. "Sfondi" is Italian for "backgrounds".

- Ten scenes of its own: four drawn, six in ASCII.
- Twenty themes from Anthropic's `theme-examples` plugin, light and dark.
- An adjustable veil behind the text, to keep it readable.

Details in the [mod's README](plugins/sfondi/README.md) (Italian).

## barra-sessione

A bar above the prompt that shows how the session is going: context used, 5-hour and weekly limits, git branch and last commit, turns, duration and cost. "Barra sessione" means "session bar".

- Two styles: a dashboard with a small mascot, or a coloured bar with an animated background.
- With `sfondi` installed, the dashboard takes the colours of the background you chose.
- It dresses up for Christmas, New Year, Epiphany and Easter.
- It can also change the bubble of your own messages.

Type `/barra` for the settings and `/bolla` for the message bubble. To fill the git section, the mod runs `git branch`, `git status` and `git log` in the session's folder. Details in the [mod's README](plugins/barra-sessione/README.md) (Italian).

## Repository layout

```
.claude-plugin/marketplace.json      the marketplace
docs/                                images for the READMEs
plugins/
  coordinator/                       skill, with card template and example
  sfondi/                            mod: animated backgrounds
  barra-sessione/                    mod: session bar
```

## License

[MIT](LICENSE), except for the files by Anthropic inside `sfondi`: the themes in `hooks/temi-esempio/` are under [Apache 2.0](plugins/sfondi/LICENSE-theme-examples), and `hooks/make-colors.js` is the colour helper Claude Code provides for mods, included unchanged.

This is a personal project, not affiliated with Anthropic.
