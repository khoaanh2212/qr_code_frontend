import { Fragment, type ReactNode } from "react";

/**
 * A translated sentence with `{name}` slots filled by elements (links inside a sentence, which
 * every language may place differently). Unknown slots stay as written.
 */
export function richText(template: string, parts: Record<string, ReactNode>): ReactNode {
  return template.split(/(\{[a-z]+\})/).map((piece, i) => {
    const slot = /^\{([a-z]+)\}$/.exec(piece)?.[1];
    return <Fragment key={i}>{slot && Object.hasOwn(parts, slot) ? parts[slot] : piece}</Fragment>;
  });
}
