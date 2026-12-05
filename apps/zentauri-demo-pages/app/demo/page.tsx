import type { Metadata } from "next";
import { Button } from "@zentauri-ui/zentauri-components/ui/buttons";
import {
  Card,
  CardBody,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@zentauri-ui/zentauri-components/ui/card";
import { Heading, Text } from "@zentauri-ui/zentauri-components/ui/typography";

import { demoRoutes } from "./landing-data";

export const metadata: Metadata = {
  title: "Zentauri UI demos",
  description:
    "Explore analytics, workspace settings, and a live job monitor built with Zentauri UI.",
};

export default function DemoIndexPage() {
  return (
    <main
      data-theme="dark"
      className="min-h-screen bg-background px-4 py-10 text-foreground sm:px-6 sm:py-14 lg:px-8"
    >
      <section className="mx-auto max-w-7xl space-y-8">
        <header className="max-w-2xl space-y-4">
          <Heading
            level={1}
            displayLevel={1}
            className="text-4xl text-white sm:text-6xl"
          >
            Zentauri UI demos
          </Heading>
          <Text size="lg" className="text-slate-300">
            Try complete workflows built with the published component library.
          </Text>
        </header>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {demoRoutes.map((route) => (
            <Card
              key={route.slug}
              appearance={route.appearance}
              rounded="lg"
              size="lg"
              className="flex min-w-0 flex-col"
            >
              <CardHeader>
                <CardTitle as="h2">{route.label}</CardTitle>
                <CardDescription>{route.description}</CardDescription>
              </CardHeader>
              <CardBody className="mt-auto">
                <Button
                  as="link"
                  appearance="outline"
                  href={`/demo/${route.slug}`}
                >
                  Open {route.label}
                </Button>
              </CardBody>
            </Card>
          ))}
        </div>
      </section>
    </main>
  );
}
