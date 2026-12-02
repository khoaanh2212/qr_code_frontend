import { UseCasePage, industryPageMetadata } from "@/features/use-case-pages/use-case-page";

export const generateMetadata = () => industryPageMetadata("realEstate");

export default function Page() {
  return <UseCasePage useCase="realEstate" />;
}
