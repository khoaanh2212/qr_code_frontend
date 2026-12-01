import { HostedPage, hostedPageMetadata } from "@/features/qr-type-pages/hosted-page";

export const generateMetadata = () => hostedPageMetadata("contact");

export default function Page() {
  return <HostedPage page="contact" />;
}
