import { createFileRoute } from "@tanstack/react-router";
import { ProductLandingPage } from "@/components/product-landing-page";
import { dairyErp } from "@/lib/landing-pages";

export const Route = createFileRoute("/dairy-erp")({
  component: () => <ProductLandingPage page={dairyErp} />,
});
