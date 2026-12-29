import { createFileRoute } from "@tanstack/react-router";
import { ProductLandingPage } from "@/components/product-landing-page";
import { pythonCourse } from "@/lib/landing-pages";

export const Route = createFileRoute("/python-fastapi-devops-course")({
  component: () => <ProductLandingPage page={pythonCourse} />,
});
