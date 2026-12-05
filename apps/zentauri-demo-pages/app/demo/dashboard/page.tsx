import { Dashboard } from "@/components/dashboard/sub-components/dashboard";
import { ToastProvider } from "@zentauri-ui/zentauri-components/ui/toast";
import { type Metadata } from "next";
import { connection } from "next/server";

export async function generateMetadata(): Promise<Metadata> {
  const metadata: Metadata = {
    title: "Zentauri Analytics Dashboard",
    description:
      "A themeable analytics dashboard built entirely with Zentauri UI components. Switch themes live and copy the source.",
  };
  return metadata;
}

export default async function DashboardPage() {
  await connection();
  return (
    <ToastProvider>
      <Dashboard />
    </ToastProvider>
  );
}
