/**
 * Structured data (schema.org JSON-LD) for search engines. The data comes from our own message
 * catalogs and config, never from users; escaping "<", ">" and "&" still keeps any "</script>"
 * inside a string from ending the element, and JSON.parse reads the \uXXXX escapes back.
 */
export function jsonLdText(data: object): string {
  return JSON.stringify(data).replace(/[<>&\u2028\u2029]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`);
}

export function JsonLd({ data }: { data: object }) {
  // The one sanctioned use: a data block is not executed, and jsonLdText escapes it (see above).
  // eslint-disable-next-line react/no-danger
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdText(data) }} />;
}
