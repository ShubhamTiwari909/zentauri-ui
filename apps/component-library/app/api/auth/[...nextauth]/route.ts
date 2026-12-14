import type { NextRequest } from "next/server";
import { feedbackAuthIsConfigured, handlers } from "@/lib/feedback-auth";

export function GET(request: NextRequest) {
  return feedbackAuthIsConfigured()
    ? handlers.GET(request)
    : new Response(null, { status: 404 });
}

export function POST(request: NextRequest) {
  return feedbackAuthIsConfigured()
    ? handlers.POST(request)
    : new Response(null, { status: 404 });
}
