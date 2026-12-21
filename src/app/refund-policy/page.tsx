import type { Metadata } from "next";
import { PolicyPage } from "@/components/layout/PolicyPage";

export const metadata: Metadata = {
  title: "Refund and Cancellation Policy",
  description:
    "Refund and Cancellation Policy for website design and development services provided by Biswaranjan Pradhan through Brixon7 and Kalinga Pixel.",
};

export default function RefundPolicyPage() {
  return (
    <PolicyPage
      title="Refund and Cancellation Policy"
      lastUpdated="21 December 2026"
      intro={[]}
      sections={[
        {
          title: "Before work begins",
          text: "If a client cancels before work on a paid project has begun, any advance paid for that project will be refunded, less any non-refundable third-party charges already incurred with the client's approval.",
        },
        {
          title: "After work begins",
          text: "Website design and development is custom work. If a client cancels after work has begun, we may retain payment for work already completed and costs already incurred. Any remaining unused advance will be refunded.",
        },
        {
          title: "Delivered work",
          text: "Payments for completed and delivered work are not refundable merely because the client later decides not to use the website. If delivered work materially differs from the written agreed scope, we will first make reasonable efforts to correct it.",
        },
        {
          title: "Third-party charges",
          text: "Domain, hosting and other third-party charges are subject to the relevant provider's refund policy and may be non-refundable.",
        },
        {
          title: "Refund method and timing",
          text: "Approved refunds are sent to the original payment method where possible. Processing time depends on the payment provider and the client's bank.",
        },
        {
          title: "How to request",
          text: "Refund or cancellation requests should be sent in writing to biswaranjanpradhanbiswa86@gmail.com with the business name and payment details.",
        },
      ]}
    />
  );
}
