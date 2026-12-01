import { HostedPage, hostedPageMetadata } from "@/features/qr-type-pages/hosted-page";

export const generateMetadata = () => hostedPageMetadata("coupon");

export default function Page() {
  return <HostedPage page="coupon" />;
}
