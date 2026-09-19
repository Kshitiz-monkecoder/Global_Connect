import type { Metadata } from "next";
import UnderConstruction from "@/components/sections/UnderConstruction";

export const metadata: Metadata = {
  title: "Page not found | Global Connect",
};

export default function NotFound() {
  return (
    <UnderConstruction
      title="Page Not Found"
      joke="This page has wandered off the itinerary. Our guides cannot find it either, and they once tracked down a missing passenger in Kathmandu at 3am."
    />
  );
}
