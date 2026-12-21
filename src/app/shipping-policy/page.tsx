import type { Metadata } from "next";
import { PolicyPage } from "@/components/layout/PolicyPage";

export const metadata: Metadata = {
  title: "Shipping Policy",
  description:
    "Shipping and digital delivery policy for services provided by Biswaranjan Pradhan through Brixon7 and Kalinga Pixel.",
};

export default function ShippingPolicyPage() {
  return (
    <PolicyPage
      title="Shipping Policy"
      lastUpdated="21 December 2026"
      intro={["We provide digital services only. No physical products are shipped."]}
      sections={[
        {
          title: "Digital delivery",
          text: "Completed websites and related digital deliverables are delivered electronically, for example by website link, deployment to the agreed hosting, or transfer of agreed files/access.",
        },
        {
          title: "Delivery time",
          text: "The estimated delivery schedule is confirmed in writing for each project before work begins. Timelines may change if content, access, approvals or third-party services are delayed.",
        },
        {
          title: "Delivery confirmation",
          text: "Delivery is considered complete when the agreed website or files are made available to the client and the client is notified in writing.",
        },
        {
          title: "Support after delivery",
          text: "Any included support period or maintenance service will be stated in the project agreement. Additional changes after delivery may be quoted separately.",
        },
        {
          title: "Contact",
          text: "Delivery questions can be sent to biswaranjanpradhanbiswa86@gmail.com.",
        },
      ]}
    />
  );
}
