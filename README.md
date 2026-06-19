# Bisque — Claude Code plugin marketplace

Public distribution point for the **Bisque** Claude Code plugin — a persistent
memory layer for your AI agent (context that survives across sessions, devices,
and AI providers).

> This repo is generated. The `plugin/` directory is mirrored automatically from
> the Bisque monorepo's `packages/plugin/` — do not hand-edit it here. Only
> `.claude-plugin/marketplace.json` and this README are maintained directly.

## Install

```bash
# 1. Install the CLI (public on npm)
npm install -g bisque-cli
bisque auth login

# 2. Install the Claude Code plugin
bisque plugin install
```

`bisque plugin install` runs, under the hood:

```bash
claude plugin marketplace add Kokonaut/bisque-marketplace
claude plugin install bisque@bisque-marketplace
```

### Or add it directly (no CLI)

```bash
claude plugin marketplace add Kokonaut/bisque-marketplace
claude plugin install bisque@bisque-marketplace
```

Then restart Claude Code (or `/reload-plugins`) and try `/bisque:recall` or the
`bisque` skill.

## What's here

```
.
├── .claude-plugin/marketplace.json   # catalog: the `bisque` plugin → ./plugin
└── plugin/                           # the plugin (commands + skills), mirrored from the monorepo
    ├── .claude-plugin/plugin.json
    ├── commands/
    └── skills/bisque/
```
