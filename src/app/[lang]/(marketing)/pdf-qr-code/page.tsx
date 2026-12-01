import { HostedPage, hostedPageMetadata } from "@/features/qr-type-pages/hosted-page";

export const generateMetadata = () => hostedPageMetadata("pdf");

export default function Page() {
  return <HostedPage page="pdf" />;
}
