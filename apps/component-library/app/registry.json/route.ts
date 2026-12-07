import registry from "../../../../packages/components/cli/registry.json";

export const dynamic = "force-static";

export function GET() {
  return Response.json(registry);
}
