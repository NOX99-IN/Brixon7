import type { Metadata } from "next";
import { PolicyPage } from "@/components/layout/PolicyPage";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "Privacy Policy for Brixon7 and Kalinga Pixel, operated by Biswaranjan Pradhan, Bhubaneswar, Odisha, India.",
};

export default function PrivacyPage() {
  return (
    <PolicyPage
      title="Privacy Policy"
      lastUpdated="21 December 2026"
      intro={[
        "Biswaranjan Pradhan (Brixon7 / Kalinga Pixel), Bhubaneswar, Odisha, India, respects the privacy of visitors and clients.",
      ]}
      sections={[
        {
          title: "Information we collect",
          text: "We may collect contact details and project information that a visitor or client voluntarily sends to us, such as name, business name, email address, phone number and project requirements.",
        },
        {
          title: "How we use information",
          text: "We use this information to respond to enquiries, prepare demos or quotations, deliver agreed services, process payments and provide project support.",
        },
        {
          title: "Payments",
          text: "Payments are processed by payment providers such as Razorpay. We do not store customers' full card numbers or banking passwords.",
        },
        {
          title: "Sharing",
          text: "We do not sell personal information. Information may be shared with service providers only where necessary to deliver the agreed service, process payment, host a website or comply with law.",
        },
        {
          title: "Data retention",
          text: "Enquiry and project records are kept only as long as reasonably needed for business, accounting and legal purposes.",
        },
        {
          title: "Your choices",
          text: "You may contact us at biswaranjanpradhanbiswa86@gmail.com to ask about, correct or request deletion of personal information we hold about you, subject to legal and accounting requirements.",
        },
        {
          title: "Cookies and analytics",
          text: "If analytics or cookies are added to this website in future, this policy will be updated to explain their use.",
        },
      ]}
    />
  );
}
