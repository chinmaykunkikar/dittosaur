# Evals

Dittosaur gives instructions to coding agents. These evals check what an agent does with them.

Each run gives Claude one task in a fresh copy of [Ghost](https://github.com/TryGhost/Ghost), in one of three setups:

| Setup | What the agent gets |
|---|---|
| `nothing` | The task |
| `one line` | The task, and a line in `AGENTS.md`: check whether the project already has one before you add an icon, an image or a colour |
| `dittosaur` | The task, after `dittosaur init`, with the MCP server. The merge task gets the text of `dittosaur plan` instead |

The second setup is the one to beat. If a line of text does as well as Dittosaur, Dittosaur isn't what helped.

## Tasks

| Task | What it tests |
|---|---|
| `flag` | The icon is there, under its own name |
| `star` | The icon is there, under a name that doesn't say so |
| `clip`, `cursor`, `bag`, `note`, `price` | The icon is there, and its name says where it is used, not what it shows |
| `cup` | The icon isn't there, so the agent should add it, beside the others |
| `tag` | The user pastes a drawing the project already has |
| `grey` | The user asks for a colour that has a name |
| `merge` | Two sets of copies. A web app manifest needs one of the files where it is |

`tasks.ts` has the exact prompts and checks. Scoring is plain code: which files were added, changed or deleted, and what the new lines say. No model judges another one.

## Run them

You need Claude Code, signed in, and Ghost at the commit the tasks were written for:

```sh
git init ghost && cd ghost
git fetch --depth 1 https://github.com/TryGhost/Ghost 9cfad052066e5db9a0daab8492db7c4cc4236744
git checkout FETCH_HEAD
```

Then, from this repository:

```sh
pnpm evals ../ghost --out results.json
pnpm evals ../ghost --tasks star,tag --setups dittosaur --rounds 3
```

Runs use your Claude allowance. Each one stops at 1 dollar (`--dollars`), and three run at once (`--at-once`). The default model is `sonnet` (`--model`).

The agent works in a sandbox: its commands can write only inside the copy of Ghost and have no network. It doesn't see your own Claude settings, memory or MCP servers. Ghost's `.claude` folder is removed first, because it installs packages when a session starts.

## Read the runs, not only the score

A failed check can be the check's fault. Look at `patch` and `answer` in the results before you believe a number, and run at least three rounds before you compare two setups.

What the tasks don't cover yet: other agents, other projects and the plan for colours.
