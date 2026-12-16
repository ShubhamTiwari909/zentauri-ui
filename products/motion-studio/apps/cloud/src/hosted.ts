import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import type { IncomingMessage, ServerResponse } from "node:http";
import { z } from "zod";
import { report, validate } from "../../../packages/mcp/src/validate";
import { batchSchema } from "../../../packages/mcp/src/operations";
import { Denied, type Repository, type Identity } from "./store";

// Register the hosted allowlist from scratch. No local filesystem tools,
// ambient cwd, user-controlled resources, or persistent HTTP sessions.
export async function hosted(
  req: IncomingMessage,
  res: ServerResponse,
  body: unknown,
  db: Repository,
  user: Identity,
) {
  const library = db.list(user);
  const server = new McpServer({ name: "motion-studio-cloud", version: "0.1.0" });
  const transport = new StreamableHTTPServerTransport({ enableJsonResponse: true });
  const run = (fn: () => object) => {
    try {
      const result = db.transaction(() => {
        db.list(user);
        return fn();
      });
      return {
        content: [{ type: "text" as const, text: JSON.stringify(result) }],
        structuredContent: { ...result },
      };
    } catch (e) {
      return {
        isError: true,
        content: [
          {
            type: "text" as const,
            text: e instanceof Denied ? e.message : "Could not complete operation",
          },
        ],
      };
    }
  };
  const id = { projectId: z.string().max(128) };
  server.registerTool(
    "list_projects",
    { description: "List assigned projects and current revisions." },
    () => run(() => db.list(user)),
  );
  server.registerTool("get_project", { inputSchema: id }, ({ projectId }) =>
    run(() => db.get(user, projectId)),
  );
  server.registerTool("validate_project", { inputSchema: id }, ({ projectId }) =>
    run(() => report(validate(db.get(user, projectId).project))),
  );
  if (
    user.scopes.includes("projects:write") &&
    (library.owner || library.projects.some((p) => p.role === "editor"))
  ) {
    server.registerTool(
      "apply_operations",
      {
        description:
          "Preview against baseRevision. Commit the identical operations with dryRun false, the reviewed candidateDigest and a fresh requestId. Commit creates a cloud revision.",
        inputSchema: batchSchema,
      },
      (args) => run(() => db.apply(user, args)),
    );
    if (db.isOwner(user))
      server.registerTool(
        "create_project",
        { inputSchema: { project: z.record(z.string(), z.unknown()) } },
        ({ project }) => run(() => db.save(user, project)),
      );
  }
  res.once("close", () => void server.close());
  await server.connect(transport);
  await transport.handleRequest(req, res, body);
}
