/** Original illustration: a fan of CBC documents with a cap and a download badge. Uses theme tokens so it works in light and dark mode. */
export function HeroArt({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 520 440" role="img" aria-label="Illustration of lesson plans, schemes of work and exam papers ready to download" className={className}>
      <circle cx="262" cy="224" r="188" className="fill-soft" />
      <circle cx="262" cy="224" r="140" className="fill-surface" opacity="0.55" />

      {/* back document */}
      <g transform="rotate(-9 190 230)">
        <rect x="92" y="84" width="204" height="270" rx="18" className="fill-surface stroke-border" strokeWidth="2" />
        <rect x="116" y="112" width="96" height="14" rx="7" className="fill-bright" />
        <rect x="116" y="146" width="148" height="9" rx="4.5" className="fill-border" />
        <rect x="116" y="168" width="130" height="9" rx="4.5" className="fill-border" />
        <rect x="116" y="190" width="148" height="9" rx="4.5" className="fill-border" />
        <rect x="116" y="228" width="148" height="56" rx="10" className="fill-soft" />
      </g>

      {/* middle document */}
      <g transform="rotate(3 270 230)">
        <rect x="168" y="70" width="204" height="282" rx="18" className="fill-surface stroke-border" strokeWidth="2" />
        <rect x="192" y="98" width="110" height="14" rx="7" className="fill-primary" />
        <g className="fill-border">
          <rect x="192" y="132" width="156" height="9" rx="4.5" />
          <rect x="192" y="154" width="140" height="9" rx="4.5" />
          <rect x="192" y="176" width="156" height="9" rx="4.5" />
        </g>
        <g className="stroke-bright" fill="none" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path d="m194 218 7 7 13-14" />
          <path d="m194 250 7 7 13-14" />
          <path d="m194 282 7 7 13-14" />
        </g>
        <g className="fill-border">
          <rect x="228" y="214" width="110" height="9" rx="4.5" />
          <rect x="228" y="246" width="96" height="9" rx="4.5" />
          <rect x="228" y="278" width="110" height="9" rx="4.5" />
        </g>
      </g>

      {/* front document */}
      <g transform="rotate(11 360 260)">
        <rect x="262" y="104" width="196" height="260" rx="18" className="fill-surface stroke-border" strokeWidth="2" />
        <rect x="262" y="104" width="196" height="54" rx="18" className="fill-navy" />
        <rect x="262" y="140" width="196" height="18" className="fill-navy" />
        <rect x="284" y="124" width="84" height="12" rx="6" fill="#fff" opacity="0.9" />
        <g className="fill-border">
          <rect x="284" y="184" width="150" height="9" rx="4.5" />
          <rect x="284" y="206" width="126" height="9" rx="4.5" />
          <rect x="284" y="228" width="150" height="9" rx="4.5" />
          <rect x="284" y="250" width="110" height="9" rx="4.5" />
        </g>
        <rect x="284" y="284" width="84" height="32" rx="10" className="fill-accent" />
      </g>

      {/* graduation cap */}
      <g transform="translate(70 40) rotate(-12 60 40)">
        <path d="M60 8 118 34 60 60 2 34z" className="fill-navy" />
        <path d="M30 48v22c0 8 13 16 30 16s30-8 30-16V48L60 62z" className="fill-primary" />
        <path d="M112 38v32" className="stroke-accent" strokeWidth="4" strokeLinecap="round" />
        <circle cx="112" cy="76" r="6" className="fill-accent" />
      </g>

      {/* download badge */}
      <g transform="translate(396 318)">
        <circle cx="42" cy="42" r="42" className="fill-accent" />
        <g fill="none" stroke="#172b4d" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M42 22v30" />
          <path d="m27 40 15 15 15-15" />
          <path d="M26 64h32" />
        </g>
      </g>

      <circle cx="60" cy="300" r="7" className="fill-bright" opacity="0.55" />
      <circle cx="470" cy="98" r="9" className="fill-accent" opacity="0.7" />
      <circle cx="446" cy="190" r="5" className="fill-primary" opacity="0.5" />
    </svg>
  );
}
