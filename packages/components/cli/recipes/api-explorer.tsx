"use client";

import { useState } from "react";
import { ApiEndpointCard } from "@zentauri-ui/zentauri-components/ui/api-endpoint-card";
import { HttpRequestViewer } from "@zentauri-ui/zentauri-components/ui/http-request-viewer";
import { ApiResponseViewer } from "@zentauri-ui/zentauri-components/ui/api-response-viewer";
import { JsonViewer } from "@zentauri-ui/zentauri-components/ui/json-viewer";
import { Button } from "@zentauri-ui/zentauri-components/ui/buttons";

const fixtures = [
  {
    name: "Read job",
    method: "GET",
    path: "/v1/jobs/42",
    description: "Look up the latest run of a report.",
    status: 200,
    time: 38,
    response: {
      id: 42,
      state: "complete",
      report: { rows: 184, format: "csv" },
    },
  },
  {
    name: "Create job",
    method: "POST",
    path: "/v1/jobs",
    description: "Queue a new report for processing.",
    body: { format: "csv" },
    status: 202,
    time: 64,
    response: { id: 43, state: "queued", position: 2 },
  },
  {
    name: "Missing job",
    method: "GET",
    path: "/v1/jobs/99",
    description: "Inspect the error returned for an unknown job.",
    status: 404,
    time: 12,
    response: {
      error: { code: "job_missing", message: "Job 99 was not found." },
    },
  },
] as const;

export default function ApiExplorer() {
  const [fixture, setFixture] = useState<(typeof fixtures)[number]>(
    fixtures[0],
  );
  const [sent, setSent] = useState(false);
  const { method, path, description, response, status, time } = fixture;
  const json = { "Content-Type": "application/json" };
  return (
    <div className="min-w-0 space-y-4 text-slate-950 dark:text-slate-50">
      <div
        role="group"
        aria-label="Sample requests"
        className="flex flex-wrap gap-2"
      >
        {fixtures.map((item) => (
          <Button
            key={item.name}
            type="button"
            appearance={item === fixture ? "default" : "outline"}
            aria-pressed={item === fixture}
            onClick={() => {
              if (item !== fixture) {
                setFixture(item);
                setSent(false);
              }
            }}
          >
            {item.name}
          </Button>
        ))}
      </div>
      <div className="min-w-0 space-y-4 [&>*]:min-w-0" key={fixture.name}>
        <ApiEndpointCard
          method={method}
          path={path}
          description={description}
        />
        <h2 className="text-sm font-semibold">Request</h2>
        <div className="overflow-x-auto">
          <HttpRequestViewer
            method={method}
            url={path}
            headers={{
              Accept: "application/json",
              ...(method === "POST" ? json : {}),
            }}
            body={method === "POST" ? fixture.body : undefined}
            defaultTab={method === "POST" ? "body" : "headers"}
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" onClick={() => setSent(!sent)}>
            {sent ? "Clear response" : "Run sample"}
          </Button>
          <p className="text-xs">
            Local fixtures with simulated timings. No network requests.
          </p>
        </div>
        <p role="status" className="text-sm font-semibold">
          {sent ? `Response · HTTP ${status} · ${time} ms` : "Ready to run"}
        </p>
        {sent && (
          <>
            <div className="overflow-x-auto">
              <ApiResponseViewer
                status={status}
                time={time}
                body={response}
                headers={json}
              />
            </div>
            <details>
              <summary className="cursor-pointer text-sm font-medium focus-visible:outline-2">
                Explore JSON
              </summary>
              <div className="mt-2 overflow-x-auto">
                <JsonViewer data={response} />
              </div>
            </details>
          </>
        )}
      </div>
    </div>
  );
}
