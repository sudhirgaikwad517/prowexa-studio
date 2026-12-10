import { createFileRoute } from "@tanstack/react-router";
import { JobDetailPage } from "@/components/job-detail-page";

export const Route = createFileRoute("/careers_/$slug")({
  component: JobDetailPage,
});
