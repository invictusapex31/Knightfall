export function PixelHeart({ filled }: { filled: boolean }) {
  return (
    <svg
      width="16"
      height="14"
      viewBox="0 0 8 7"
      shapeRendering="crispEdges"
      className="pixel-img shrink-0"
      aria-hidden="true"
    >
      {/* Black pixel outline */}
      <path
        d="M1 0h2v1h1V0h2v1h1v2H6v1H5v1H4v1H3V5H2V4H1V3H0V1h1V0z"
        fill="#090b10"
      />
      {filled ? (
        <>
          <rect x="1" y="1" width="2" height="2" fill="#ef4444" />
          <rect x="4" y="1" width="2" height="2" fill="#ef4444" />
          <rect x="2" y="2" width="3" height="2" fill="#dc2626" />
          <rect x="3" y="4" width="1" height="1" fill="#dc2626" />
          <rect x="1" y="1" width="1" height="1" fill="#fca5a5" />
        </>
      ) : (
        <>
          <rect x="1" y="1" width="2" height="2" fill="#334155" />
          <rect x="4" y="1" width="2" height="2" fill="#334155" />
          <rect x="2" y="2" width="3" height="2" fill="#1e293b" />
          <rect x="3" y="4" width="1" height="1" fill="#1e293b" />
        </>
      )}
    </svg>
  );
}

export function CoinSpriteIcon() {
  return (
    <div
      className="pixel-img shrink-0"
      style={{
        width: 16,
        height: 16,
        backgroundImage: 'url(/assets/sprites/coin.png)',
        backgroundPosition: '0px 0px',
        backgroundRepeat: 'no-repeat',
      }}
      aria-hidden="true"
    />
  );
}

export function FruitSpriteIcon() {
  // Frame 12 in fruit.png (row 3, col 0 -> red apple at x=0, y=-48)
  return (
    <div
      className="pixel-img shrink-0"
      style={{
        width: 16,
        height: 16,
        backgroundImage: 'url(/assets/sprites/fruit.png)',
        backgroundPosition: '0px -48px',
        backgroundRepeat: 'no-repeat',
      }}
      aria-hidden="true"
    />
  );
}
