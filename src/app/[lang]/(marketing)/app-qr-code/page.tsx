import { HostedPage, hostedPageMetadata } from "@/features/qr-type-pages/hosted-page";

export const generateMetadata = () => hostedPageMetadata("app");

export default function Page() {
  return <HostedPage page="app" />;
}
