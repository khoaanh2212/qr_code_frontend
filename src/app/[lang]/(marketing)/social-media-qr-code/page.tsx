import { HostedPage, hostedPageMetadata } from "@/features/qr-type-pages/hosted-page";

export const generateMetadata = () => hostedPageMetadata("social");

export default function Page() {
  return <HostedPage page="social" />;
}
