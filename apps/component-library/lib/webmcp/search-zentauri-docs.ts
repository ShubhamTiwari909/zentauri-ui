import { z } from "zod";

import { searchSiteEntries } from "@/lib/site-search";

const input = z
  .object({
    query: z
      .string()
      .min(1)
      .max(120)
      .refine((value) => value.trim().length > 0),
    limit: z.number().int().min(1).max(20).optional(),
  })
  .strict();

export const searchZentauriDocsTool = {
  name: "search_zentauri_docs",
  description:
    "Search Zentauri UI documentation, components, hooks, guides, and recipes.",
  inputSchema: {
    type: "object",
    properties: {
      query: {
        type: "string",
        minLength: 1,
        maxLength: 120,
        description: "Search terms.",
      },
      limit: {
        type: "integer",
        minimum: 1,
        maximum: 20,
        description: "Maximum results; defaults to 10.",
      },
    },
    required: ["query"],
    additionalProperties: false,
  },
  annotations: { readOnlyHint: true },
  execute: async (args: unknown) => {
    const parsed = input.safeParse(args);
    if (!parsed.success) {
      return {
        ok: false,
        error: {
          code: "INVALID_INPUT",
          message:
            "Provide a non-blank query and an optional limit from 1 to 20.",
        },
      };
    }

    const results = searchSiteEntries(parsed.data.query)
      .slice(0, parsed.data.limit ?? 10)
      .map(({ id, label, href, group, description, external }) => ({
        id,
        label,
        href,
        group: group ?? null,
        description: description ?? null,
        external: external ?? false,
      }));
    return { ok: true, data: { results, count: results.length } };
  },
};

type ModelContext = {
  registerTool: (
    tool: typeof searchZentauriDocsTool,
    options: { signal: AbortSignal },
  ) => Promise<void>;
};

/** Register only when the browser supports WebMCP; cleanup unregisters the tool. */
export function registerSearchZentauriDocs(): () => void {
  if (typeof document === "undefined") return () => {};
  const context = (document as Document & { modelContext?: ModelContext })
    .modelContext;
  if (!context || typeof context.registerTool !== "function") return () => {};

  const controller = new AbortController();
  try {
    void Promise.resolve(
      context.registerTool(searchZentauriDocsTool, {
        signal: controller.signal,
      }),
    ).catch(() => {});
  } catch {
    // WebMCP is an optional enhancement; the regular site search remains usable.
  }
  return () => controller.abort();
}
