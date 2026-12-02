import { UseCasePage, industryPageMetadata } from "@/features/use-case-pages/use-case-page";

export const generateMetadata = () => industryPageMetadata("restaurants");

export default function Page() {
  return <UseCasePage useCase="restaurants" />;
}
