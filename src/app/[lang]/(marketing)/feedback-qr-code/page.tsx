import { HostedPage, hostedPageMetadata } from "@/features/qr-type-pages/hosted-page";

export const generateMetadata = () => hostedPageMetadata("feedback");

export default function Page() {
  return <HostedPage page="feedback" />;
}
