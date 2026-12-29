import { createFileRoute } from "@tanstack/react-router";
import { ProductLandingPage } from "@/components/product-landing-page";
import { billingSoftware } from "@/lib/landing-pages";

export const Route = createFileRoute("/custom-billing-software")({
  component: () => <ProductLandingPage page={billingSoftware} />,
});
