---
title: AI assistants (MCP)
description: Let Claude Code, Claude Desktop or Codex create, validate and export Motion Studio animations with the MCP server.
---

Motion Studio comes with an [MCP](https://modelcontextprotocol.io) server, so an AI assistant can make animations for you: it creates a project, adds layers, timelines and keyframes, checks the result against the schema and fixes what's wrong, saves a `.motionstudio.json` file you can open in the editor, and exports code for any of the 96 targets.

## Install the local server

Use Node.js 20.19 or later with npm. The versioned release archive runs on your computer, including when you use the hosted editor. Pick a folder for project files and exports. [Download the MCP release](https://github.com/ShubhamTiwari909/zentauri-ui/releases/tag/motion-studio-mcp-v0.1.0)

On macOS or Linux, run the following before registering either CLI client:

```bash
mkdir -p "$HOME/Motion Studio Projects"
studio_dir="$HOME/Motion Studio Projects"
studio_mcp="https://github.com/ShubhamTiwari909/zentauri-ui/releases/download/motion-studio-mcp-v0.1.0/motion-studio-mcp-0.1.0.tgz"
```

npm downloads the pinned archive on the first launch. When starting the server from a desktop app, make sure that app can find `npx` on its PATH or give it the absolute path to the executable.

### Codex

```bash
codex mcp add motion-studio -- npx --yes --package "$studio_mcp" -- motion-studio-mcp --dir "$studio_dir"
codex mcp list
```

Open a fresh local Codex session and ask it to run `list_samples` with Motion Studio.

### Claude Code

```bash
claude mcp add --transport stdio motion-studio -- npx --yes --package "$studio_mcp" -- motion-studio-mcp --dir "$studio_dir"
claude mcp list
```

Open a fresh Claude Code session. Claude Code defaults to registering the server for the current project and user. Add `--scope user` before the server name if you want it available in your other projects.

### Claude Desktop

In **Settings → Developer → Edit Config**, add this entry and replace the directory with an existing folder on your machine.

```json
{
  "mcpServers": {
    "motion-studio": {
      "command": "npx",
      "args": [
        "--yes",
        "--package",
        "https://github.com/ShubhamTiwari909/zentauri-ui/releases/download/motion-studio-mcp-v0.1.0/motion-studio-mcp-0.1.0.tgz",
        "--",
        "motion-studio-mcp",
        "--dir",
        "/Users/you/Motion Studio Projects"
      ]
    }
  }
}
```

Restart Claude Desktop and start a local chat. On Windows, if the client cannot start `npx` directly, use `cmd` as the command and start the argument list with `/c` and `npx`. Use a Windows path for the workspace.

### Build from source

Contributors can run `pnpm --filter @motion-studio/mcp build` from the Zentauri workspace root. Register `node` with the absolute path to `products/motion-studio/packages/mcp/dist/cli.js` and pass `--dir` with your workspace path.

## Ask for an animation

Ask as you would ask a motion designer, and say where it's going:

> Make a hero entrance for our landing page: the headline rises in word by word, the subtitle fades in after it, and the call-to-action button pops in last and lifts a little on hover. Save it as `hero.motionstudio.json` and export it for React with Tailwind and Motion, in TypeScript, into `src/animations/hero`.

The assistant usually reads the reference and a sample first, builds the project, validates it, and fixes anything the schema rejects before saving and exporting. Open the saved file in the editor with **Open** to see it, adjust it by hand, and save it back; the assistant can open the file again to keep working on it.

Clients that support MCP prompts also list two: **design-animation** takes a brief (and optionally an export target and a file name) and gives the assistant the workflow and guidance, and **learn-from-tour** walks through one [feature tour](../../getting-started/#run-the-editor) sample setting by setting.

## What the server offers

| Tools                                                                          | What they do                                                                                                                                         |
| ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `get_reference`                                                                | The project format by topic: elements, styles, properties, eases, stagger, triggers, the rules across a file, export targets, and animation guidance |
| `list_samples`, `get_sample`                                                   | The seven samples and the six feature-tour samples, with what each uses; open one as a starting point                                                |
| `create_project`, `set_project`, `get_project`, `list_projects`                | Start a project, or replace or read a whole document                                                                                                 |
| `add_element`, `update_element`, `remove_element`                              | Layers: add, change (frame and style merge), rename, restack, remove with their children and tracks                                                  |
| `add_timeline`, `update_timeline`, `remove_timeline`                           | Timelines and their triggers and markers                                                                                                             |
| `add_track`, `update_track`, `remove_track`, `set_keyframe`, `remove_keyframe` | Tracks and their keys                                                                                                                                |
| `validate_project`                                                             | Checks a project against the schema and reports each problem with the schema's own message and where it is                                           |
| `open_project_file`, `save_project_file`                                       | Read and write `.motionstudio.json` files. Older files are upgraded; only valid projects are saved; existing files are replaced only when asked      |
| `export_project`                                                               | Generates and formats the code for one target, and returns it or writes it to a folder                                                               |

It also serves the format reference, the guidance, the project's JSON Schema and every sample as resources, for clients that let you attach them to a conversation.

Every edit returns the project's validation, so the assistant sees a mistake, such as `"opacity" value is out of range` at `timeline "intro" › track "badge-opacity" › keyframes[1] › v`, as soon as it makes it.

## Good to know

- Projects the assistant is working on live in the server's memory until it saves them. Ask it to save before you close the client.
- The file tools are confined to the working directory or the folder selected with `--dir`. Paths through symlinks inside that folder are refused. Existing files and non-empty export folders require overwrite permission, except when saving a project back to its own file.
- Hidden layers are left out of exports, as in the editor, and the export says which.

Why the server works the way it does is in [ADR 0025](../../decisions/0025-mcp-server/).
