import { expect, it } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createServer } from "../server";
import fixture from "../../../../examples/media-fixtures/slider.motionstudio.json" with { type: "json" };
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
it("limits local media tools to opted-in servers and enforces project revisions", async () => {
  const dir = await mkdtemp(join(tmpdir(), "studio-media-"));
  const client = new Client({ name: "media-test", version: "1" });
  try {
    const [a, b] = InMemoryTransport.createLinkedPair();
    await createServer({ cwd: dir, mediaJobs: true }).connect(b);
    await client.connect(a);
    expect(
      (await client.listTools()).tools.filter((t) => t.name.startsWith("media_")),
    ).toHaveLength(4);
    const call = async (name: string, args: Record<string, unknown>) => {
      const r = await client.callTool({ name, arguments: args });
      const [first] = r.content as { text: string }[];
      return JSON.parse(first!.text);
    };
    const { projectId } = await call("set_project", { project: fixture });
    const input = {
      version: 1,
      projectId,
      revision: 12,
      rangeMs: [0, 100],
      fps: { num: 30, den: 1 },
      width: 640,
      height: 360,
      format: "png-sequence",
      alpha: true,
    };
    expect((await call("media_start", input)).issues[0].path).toBe("revision");
    const caps = await call("media_capabilities", {});
    expect(caps.gif).toBe(false);
    if (caps.png) {
      const job = await call("media_start", { ...input, revision: 0 });
      expect(job.total).toBe(3);
      for (let i = 0; i < 400; i++) {
        const status = await call("media_status", { id: job.id });
        if (status.status !== "running") {
          expect(status.status, status.error).toBe("complete");
          expect(status.manifest).toBe("media-" + job.id + "/manifest.json");
          return;
        }
        await new Promise((r) => setTimeout(r, 50));
      }
      throw Error("Render timed out");
    } else expect((await call("media_start", { ...input, revision: 0 })).status).toBe("blocked");
  } finally {
    await client.close();
    await rm(dir, { recursive: true, force: true });
  }
}, 30000);
