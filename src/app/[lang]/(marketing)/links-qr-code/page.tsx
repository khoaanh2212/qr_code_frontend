import { HostedPage, hostedPageMetadata } from "@/features/qr-type-pages/hosted-page";

export const generateMetadata = () => hostedPageMetadata("links");

export default function Page() {
  return <HostedPage page="links" />;
}
