/**
 * The home hero's cover art (user's request, 2026-12-02: "a picture like the reference's"): large
 * soft shapes a few shades lighter than the Navy band, after qr-code-generator.com's hero, drawn
 * from ProofQR's own marks: a crop-mark corner, a rounded finder ring, a starburst and pills.
 * Decoration only, behind the content; it never carries meaning.
 */
export function HeroArt() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMax slice"
      className="pointer-events-none absolute inset-0 size-full"
    >
      <g fill="#134680">
        {/* Left: a crop-mark corner and a tall pill behind the starburst. */}
        <path d="M0 470h150a90 90 0 0 1 90 90v340H120V590H0z" />
        <rect x="250" y="520" width="230" height="420" rx="115" />
        {/* Right: a rounded finder ring and a quarter disc. */}
        <path
          fillRule="evenodd"
          d="M1110 560a110 110 0 0 1 110-110h110a110 110 0 0 1 110 110v380h-330zM1190 590a50 50 0 0 1 50-50h70a50 50 0 0 1 50 50v90a50 50 0 0 1-50 50h-70a50 50 0 0 1-50-50z"
        />
        <path d="M1440 120v260a260 260 0 0 1-260-260z" />
      </g>
      <g fill="#1a5296">
        <path d="M170 610L191 667L235 625L229 686L287 666L256 719L316 727L265 760L316 793L256 801L287 854L229 834L235 895L191 853L170 910L149 853L105 895L111 834L53 854L84 801L24 793L75 760L24 727L84 719L53 666L111 686L105 625L149 667Z" />
        <path d="M1330 190L1342 214L1365 201L1361 228L1387 231L1368 250L1387 269L1361 272L1365 299L1342 286L1330 310L1318 286L1295 299L1299 272L1273 269L1292 250L1273 231L1299 228L1295 201L1318 214Z" />
        <circle cx="1020" cy="860" r="70" />
      </g>
    </svg>
  );
}
