import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/components/legal-page";

export const metadata: Metadata = {
  title: "Refund Policy | Listingrowth",
  description: "Learn how payment and refund requests are handled for Listingrowth purchases.",
};

const sections: LegalSection[] = [
  {
    id: "overview",
    title: "Overview",
    content: <p>This policy explains how payment and refund questions for Listingrowth purchases are handled. It does not create a refund guarantee or eligibility period. The conditions shown for a specific purchase and applicable Paddle policies govern payment-related refund requests.</p>,
  },
  {
    id: "paddle-payments",
    title: "Payments Processed by Paddle",
    content: <p>Applicable payments are processed through Paddle.com, which acts as Merchant of Record for those transactions. Paddle handles payment processing, applicable taxes, receipts, and payment-related customer inquiries according to its policies. You may be redirected to Paddle Checkout to complete a purchase. Listingrowth remains responsible for providing the Listingrowth platform and any directory submission services purchased.</p>,
  },
  {
    id: "refund-requests",
    title: "Refund Requests",
    content: <p>Payment-related refund requests are handled through Paddle according to its applicable policies and the purchase conditions shown at checkout. Review the order receipt or purchase communication for the available Paddle customer support route. Listingrowth does not promise that a refund will be granted or processed automatically.</p>,
  },
  {
    id: "cancellations",
    title: "Subscription Cancellations",
    content: <p>Subscription management and cancellations are subject to applicable Paddle terms and the conditions presented with your purchase. Use the subscription-management option or customer support route provided in your Paddle receipt or purchase communication. Cancellation does not itself guarantee a refund; any refund request is handled under the applicable Paddle policies and purchase conditions.</p>,
  },
  {
    id: "payment-errors",
    title: "Duplicate or Incorrect Payments",
    content: <p>If you believe you were charged more than once or charged an incorrect amount, contact Paddle through the customer support details in your receipt or purchase communication so the payment can be reviewed. You may also contact Listingrowth if the issue relates to your account or the Services.</p>,
  },
  {
    id: "service-issues",
    title: "Service-Related Issues",
    content: <p>For problems with your Listingrowth account, platform access, project workspace, or directory submission services, contact Listingrowth at <a href="mailto:hello@listingrowth.com">hello@listingrowth.com</a>. Listingrowth is responsible for its platform and directory submission services. Contacting Listingrowth about a service issue does not guarantee a payment refund; any payment-related request remains subject to applicable Paddle policies and purchase conditions.</p>,
  },
  {
    id: "contact",
    title: "Contact Information",
    content: <p>For Listingrowth service-related questions, email <a href="mailto:hello@listingrowth.com">hello@listingrowth.com</a>. For payment-related refund, receipt, or transaction questions, use the Paddle support details provided with your purchase.</p>,
  },
];

export default function RefundPolicyPage() {
  return <LegalPage label="Listingrowth legal" title="Refund Policy" intro={<p>How payment questions, refund requests, and Listingrowth service issues are routed.</p>} sections={sections} />;
}
