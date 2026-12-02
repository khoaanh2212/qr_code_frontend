import { shareImageFor } from "@/features/og/share-image";

export { alt, contentType, size } from "@/features/og/share-image";

/** Share image of the public pages without their own (home, pricing, legal): the site's promise. */
export default shareImageFor((t) => t.home.title);
