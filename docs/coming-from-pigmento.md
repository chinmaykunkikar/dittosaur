# Coming from Pigmento

Dittosaur was called Pigmento up to version 0.2.0.

Start by running `dittosaur` in one of your projects. The first time, it copies your projects and choices from `~/.pigmento` and replaces the Pigmento page if that is still running. A `pigmento.config.ts` keeps working. If you set `PIGMENTO_HOME`, rename it to `DITTOSAUR_HOME` and keep the folder.

If your coding agent uses Pigmento, connect it again:

```sh
claude mcp remove pigmento
claude mcp add dittosaur -- dittosaur mcp
```

Then run `dittosaur init` in each project where you ran `pigmento init`. It replaces the old note. If you didn't install Dittosaur, use `npx -y dittosaur mcp` after the `--`, and `npx dittosaur init`.

When you no longer need Pigmento, delete `~/.pigmento` and, if you installed it with the one line, `~/.local/bin/pigmento`.
