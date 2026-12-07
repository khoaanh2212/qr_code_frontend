import { TypePage, typePageMetadata } from "@/features/qr-type-pages/type-page";

export const generateMetadata = () => typePageMetadata("gs1");

export default function Page() {
  return <TypePage type="gs1" />;
}
