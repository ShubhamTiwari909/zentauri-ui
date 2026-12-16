import { it, expect } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { fixture } from "./fixture";
import project from "../../../examples/static-site/button.motionstudio.json";

it("serves OAuth discovery and rejects unintended clients and identities", async () => {
  const { origin, close } = await fixture();
  try {
    const mcp = origin + "/mcp";
    const response = await fetch(mcp);
    expect(response.status).toBe(401);
    expect(response.headers.get("www-authenticate")).toContain("oauth-protected-resource");
    expect(
      await (await fetch(origin + "/.well-known/oauth-protected-resource/mcp")).json(),
    ).toMatchObject({ resource: mcp });
    for (const token of [
      "wrong",
      "issuer",
      "unauthorized",
      "invalid",
      "expired",
      "unverified",
      "web-owner",
      "unknown",
      "owner",
    ]) {
      const status = await fetch(mcp, {
        method: "POST",
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        body: "{}",
      });
      expect(status.status, token).toBe(token === "owner" ? 406 : token === "unknown" ? 403 : 401);
    }
    expect((await fetch(origin + "/cloud/callback?state=x")).status).toBe(401);
  } finally {
    close();
  }
});
it("uses PKCE and a protected session to share the exact revision with a real HTTP MCP client", async () => {
  const { origin, close } = await fixture();
  const client = new Client({ name: "test", version: "1" });
  try {
    const initial = await fetch(origin + "/cloud/login", { redirect: "manual" });
    const auth = await fetch(initial.headers.get("location")!, { redirect: "manual" });
    const loginCookie = initial.headers.get("set-cookie")!.split(";")[0]!;
    const tamper = (value: string) => value.replace(/=./, (m) => (m === "=A" ? "=B" : "=A"));
    const denied = await fetch(auth.headers.get("location")!, {
      redirect: "manual",
      headers: { cookie: tamper(loginCookie) },
    });
    expect(denied.status).toBe(401);
    const callback = await fetch(auth.headers.get("location")!, {
      redirect: "manual",
      headers: { cookie: loginCookie },
    });
    expect(callback.status).toBe(302);
    const cookie = callback.headers.get("set-cookie")!.split(";")[0]!;
    expect(callback.headers.get("set-cookie")).toContain("Secure; HttpOnly; SameSite=Lax");
    expect(cookie).not.toEqual(loginCookie);
    const api = (data: object, session = "", from = origin, handle = cookie) =>
      fetch(origin + "/cloud/api", {
        method: "POST",
        headers: {
          origin: from,
          cookie: handle,
          "content-type": "application/json",
          "x-session": session,
          "x-studio-request": "editor",
        },
        body: JSON.stringify(data),
      });
    for (const invalid of [loginCookie, tamper(cookie), cookie.slice(0, -5)]) {
      expect((await api({ action: "list" }, "", origin, invalid)).status).toBe(401);
    }
    const list = await api({ action: "list" });
    expect(list.status).toBe(200);
    const session = list.headers.get("x-session")!;
    expect((await api({ action: "save", project })).status).toBe(403);
    expect((await api({ action: "save", project }, session, "https://other.invalid")).status).toBe(
      403,
    );
    const saved = await (await api({ action: "save", project }, session)).json();
    await client.connect(
      new StreamableHTTPClientTransport(new URL(origin + "/mcp"), {
        requestInit: { headers: { Authorization: "Bearer owner" } },
      }),
    );
    expect((await client.listTools()).tools.map((t) => t.name).sort()).toEqual([
      "apply_operations",
      "create_project",
      "get_project",
      "list_projects",
      "validate_project",
    ]);
    const { projectId } = saved;
    const read = await client.callTool({ name: "get_project", arguments: { projectId } });
    expect(read.structuredContent).toMatchObject({ revision: 0, projectId });
    const args = {
      version: 1,
      projectId,
      baseRevision: 0,
      requestId: "first",
      operations: [{ op: "scaleTime", timelineId: "intro", factor: 1.5 }],
    };
    const preview = await client.callTool({ name: "apply_operations", arguments: args });
    const result = await client.callTool({
      name: "apply_operations",
      arguments: {
        ...args,
        requestId: "second",
        dryRun: false,
        candidateDigest: (preview.structuredContent as { candidateDigest: string }).candidateDigest,
      },
    });
    expect(result.structuredContent).toMatchObject({ revision: 1 });
    expect(await (await api({ action: "get", projectId }, session)).json()).toMatchObject({
      revision: 1,
    });
    expect((await api({ action: "save", project, base: saved }, session)).status).toBe(409);
    await api({ action: "logout" }, session);
    expect((await api({ action: "list" })).status).toBe(401);
  } finally {
    await client.close();
    close();
  }
});
