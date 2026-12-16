import * as oidc from "openid-client";
import { z } from "zod";
import { provider } from "./identity";
import { Repository } from "./store";
import { createHost } from "./server";
const parsed = z
  .object({
    CLOUD_ORIGIN: z.url({ protocol: /^https$/ }),
    CLOUD_ISSUER: z.url({ protocol: /^https$/ }),
    CLOUD_CLIENT_ID: z.string().min(1),
    CLOUD_SECRET: z.string().min(1),
    CLOUD_MCP_CLIENTS: z.string().min(1),
    CLOUD_OWNER_SUB: z.string().min(1),
    CLOUD_OWNER_EMAIL: z.email(),
    CLOUD_DATABASE: z.string().min(1),
    PORT: z.coerce.number().int().min(1).max(65535).default(5199),
  })
  .safeParse(process.env);
if (!parsed.success)
  throw Error("Invalid cloud settings " + parsed.error.issues.map((i) => i.path[0]).join(", "));
const env = parsed.data;
if (!env.CLOUD_MCP_CLIENTS.split(",").every((id) => id.trim() && id.trim() !== env.CLOUD_CLIENT_ID))
  throw Error("Provide distinct MCP client IDs");
if (new URL(env.CLOUD_ORIGIN).origin !== env.CLOUD_ORIGIN)
  throw Error("Set CLOUD_ORIGIN to the exact public HTTPS origin without a trailing slash");
process.umask(0o077);
const config = await oidc.discovery(
  new URL(env.CLOUD_ISSUER),
  env.CLOUD_CLIENT_ID,
  env.CLOUD_SECRET,
);
const auth = provider(
  config,
  env.CLOUD_ORIGIN,
  env.CLOUD_MCP_CLIENTS.split(",").map((s) => s.trim()),
);
const repo = new Repository(env.CLOUD_DATABASE, auth.issuer, {
  sub: env.CLOUD_OWNER_SUB,
  email: env.CLOUD_OWNER_EMAIL,
});
createHost(env.CLOUD_ORIGIN, auth, repo).listen(env.PORT, "127.0.0.1");
