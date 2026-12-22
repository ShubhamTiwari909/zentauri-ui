import LiveJobMonitor from "@zentauri-ui/zentauri-components/recipes/live-job-monitor";
import { RecipePreview, recipeMetadata } from "../recipe-preview";

export const metadata = recipeMetadata("live-job-monitor", "Live Job Monitor");

export default function LiveJobMonitorPage() {
  return (
    <RecipePreview
      slug="live-job-monitor"
      title="Live Job Monitor"
      hint={
        "Simulate a failure, then retry the job. This example runs locally. To connect a server, pass an endpoint that sends job events for the requested run."
      }
    >
      <LiveJobMonitor />
    </RecipePreview>
  );
}
