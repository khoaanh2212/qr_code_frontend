import { HostedPage, hostedPageMetadata } from "@/features/qr-type-pages/hosted-page";

export const generateMetadata = () => hostedPageMetadata("business");

export default function Page() {
  return <HostedPage page="business" />;
}
