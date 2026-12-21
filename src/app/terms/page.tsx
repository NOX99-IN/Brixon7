import type { Metadata } from "next";
import { PolicyPage } from "@/components/layout/PolicyPage";

export const metadata: Metadata = {
  title: "Terms and Conditions",
  description:
    "Terms and Conditions for website design, development and related digital services provided by Biswaranjan Pradhan through Brixon7 and Kalinga Pixel.",
};

export default function TermsPage() {
  return (
    <PolicyPage
      title="Terms and Conditions"
      lastUpdated="21 December 2026"
      intro={[
        "These Terms and Conditions apply to website design, website development and related digital services provided by Biswaranjan Pradhan, Bhubaneswar, Odisha, India, through Brixon7 and Kalinga Pixel.",
      ]}
      sections={[
        {
          title: "Services",
          text: "We provide website design, website development, online booking/enquiry features and related digital services. The exact pages, features and deliverables for each project are confirmed in writing before work begins.",
        },
        {
          title: "Free demo",
          text: "A free demo design, if offered, is for evaluation only. It does not create an obligation for either side to continue with a paid project.",
        },
        {
          title: "Payment",
          text: "Project pricing and payment stages are confirmed before work begins. Work on a paid project starts after the agreed advance payment is received, unless otherwise agreed in writing.",
        },
        {
          title: "Client content",
          text: "The client is responsible for providing accurate business information, text, images and other content, and for confirming they have permission to use any material they supply.",
        },
        {
          title: "Revisions",
          text: "Reasonable revisions within the agreed scope are included as confirmed for the project. New features or major changes outside the agreed scope may be quoted separately.",
        },
        {
          title: "Domain and hosting",
          text: "Domain registration, hosting and third-party service charges are included only if expressly stated in the project agreement.",
        },
        {
          title: "Delivery",
          text: "Delivery timelines are estimates confirmed for each project and may change if required content, access or feedback is delayed.",
        },
        {
          title: "Ownership and use",
          text: "After full payment for the agreed project, the client may use the delivered website for their business. We may retain and reuse general skills, code patterns and non-confidential techniques used in the project.",
        },
        {
          title: "Third-party services",
          text: "We are not responsible for outages, policy changes or charges by third-party providers such as hosting companies, domain registrars, payment gateways or social-media platforms.",
        },
        {
          title: "Contact",
          text: "Questions about these terms can be sent to biswaranjanpradhanbiswa86@gmail.com.",
        },
      ]}
    />
  );
}
