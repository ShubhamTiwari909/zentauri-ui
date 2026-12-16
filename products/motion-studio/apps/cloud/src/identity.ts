import * as oidc from "openid-client";
import { z } from "zod";
import { Denied, type Identity } from "./store";

export const scopes = ["projects:read", "projects:write"];
export interface Provider {
  issuer: string;
  authorize(state: string, verifier: string): Promise<string>;
  redeem(callback: URL, state: string, verifier: string): Promise<string>;
  authenticate(token: string, web: boolean): Promise<Identity>;
}

// Require a provider that supplies the same stable account identifier for
// both registered clients and authoritative, verified mailbox claims.
export function provider(config: oidc.Configuration, origin: string, clients: string[]): Provider {
  const issuer = config.serverMetadata().issuer;
  const webId = config.clientMetadata().client_id;
  const resource = origin + "/mcp";
  return {
    issuer,
    async authorize(state, verifier) {
      return oidc.buildAuthorizationUrl(config, {
        redirect_uri: origin + "/cloud/callback",
        response_type: "code",
        scope: "email " + scopes.join(" "),
        state,
        code_challenge_method: "S256",
        code_challenge: await oidc.calculatePKCECodeChallenge(verifier),
        resource,
      }).href;
    },
    async redeem(callback, expectedState, pkceCodeVerifier) {
      const response = await oidc.authorizationCodeGrant(
        config,
        callback,
        { expectedState, pkceCodeVerifier },
        { resource },
      );
      return response.access_token;
    },
    async authenticate(token, web) {
      const claims = await oidc.tokenIntrospection(config, token, {
        token_type_hint: "access_token",
      });
      const result = z
        .object({
          active: z.literal(true),
          iss: z.literal(issuer),
          sub: z.string().min(1),
          client_id: z.string().min(1),
          email: z.email(),
          email_verified: z.literal(true),
          scope: z.string(),
          exp: z.int(),
          aud: z.union([z.string(), z.array(z.string())]),
          nbf: z.int().optional(),
          token_type: z.string(),
        })
        .safeParse(claims);
      if (!result.success) throw new Denied(401);
      const c = result.data;
      if (
        !(Array.isArray(c.aud) ? c.aud : [c.aud]).includes(resource) ||
        c.exp * 1000 <= Date.now() ||
        (c.nbf ?? 0) * 1000 > Date.now() ||
        c.token_type.toLowerCase() !== "bearer" ||
        (web ? c.client_id !== webId : !clients.includes(c.client_id) || c.client_id === webId)
      )
        throw new Denied(401);
      return {
        sub: c.sub,
        client: c.client_id,
        email: c.email,
        expires: c.exp * 1000,
        scopes: c.scope.split(" "),
      };
    },
  };
}
