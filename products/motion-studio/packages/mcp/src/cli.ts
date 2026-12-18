#!/usr/bin/env node
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createServer } from "./server";

// `--dir <folder>`: allowed file workspace, for clients that start servers elsewhere
// (Claude Desktop starts them in its own folder). Defaults to the working directory.
const { values } = parseArgs({ options: { dir: { type: "string" } } });
const server = createServer({
  mediaJobs: process.env.MOTION_STUDIO_MEDIA === "1",
  cwd: resolve(values.dir ?? process.cwd()),
});
await server.connect(new StdioServerTransport());
// stdout carries the protocol, so anything for people goes to stderr.
console.error("Motion Studio MCP server running on stdio.");
