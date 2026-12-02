import { UseCasePage, industryPageMetadata } from "@/features/use-case-pages/use-case-page";

export const generateMetadata = () => industryPageMetadata("retail");

export default function Page() {
  return <UseCasePage useCase="retail" />;
}
