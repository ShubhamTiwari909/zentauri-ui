---
title: AI assistants (MCP)
description: Let Claude Code, Claude Desktop or Codex create, validate and export Motion Studio animations with the MCP server.
---

Motion Studio comes with an [MCP](https://modelcontextprotocol.io) server, so an AI assistant can make animations for you: it creates a project, adds layers, timelines and keyframes, checks the result against the schema and fixes what's wrong, saves a `.motionstudio.json` file you can open in the editor, and exports code for any of the 96 targets.

:::note[From the repository for now]
The server is built from the repository, like the [packages](../packages/). Build it from the Zentauri workspace root:

```bash
pnpm install
pnpm --filter @motion-studio/mcp build
```

This makes `products/motion-studio/packages/mcp/dist/cli.js`. Replace `/path/to/zentauri-ui` in the commands below with the absolute repository path. Node 20.19 or later runs the built CLI.
:::

## Register it

### Claude Code

```bash
claude mcp add motion-studio -- node "/path/to/zentauri-ui/products/motion-studio/packages/mcp/dist/cli.js"
```

Run it in the project you want animations in: Claude Code starts the server there, so relative paths such as `hero.motionstudio.json` or `src/animations/hero` land in that project. Add `--scope project` to share the server with everyone working on the project through its `.mcp.json`. `claude mcp list` shows whether it connected.

### Claude Desktop

Open **Settings → Developer → Edit Config**, which opens `claude_desktop_config.json`, and add the server:

```json
{
  "mcpServers": {
    "motion-studio": {
      "command": "node",
      "args": [
        "/path/to/zentauri-ui/products/motion-studio/packages/mcp/dist/cli.js",
        "--dir",
        "/Users/you/Documents/animations"
      ]
    }
  }
}
```

Claude Desktop doesn't start servers in a folder of yours, so `--dir` names the folder that relative paths resolve against. Restart Claude Desktop; Motion Studio's tools appear under the tools menu in a new chat.

### Codex

```bash
codex mcp add motion-studio -- node "/path/to/zentauri-ui/products/motion-studio/packages/mcp/dist/cli.js"
```

Or add it to `~/.codex/config.toml` yourself:

```toml
[mcp_servers.motion-studio]
command = "node"
args = ["/path/to/zentauri-ui/products/motion-studio/packages/mcp/dist/cli.js"]
```

Like Claude Code, Codex starts the server in the folder you run it in. Add `"--dir", "/some/folder"` to `args` to pin it to one folder.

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
