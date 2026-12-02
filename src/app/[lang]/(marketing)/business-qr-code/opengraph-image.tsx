import { shareImageFor } from "@/features/og/share-image";

export { alt, contentType, size } from "@/features/og/share-image";

export default shareImageFor((t) => t.hostedPages.pages.business.linkLabel);
