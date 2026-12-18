export function PixelHeart({ filled }: { filled: boolean }) {
  return (
    <svg
      width="20"
      height="18"
      viewBox="0 0 8 7"
      shapeRendering="crispEdges"
      className="pixel-img shrink-0 drop-shadow-[0_2px_0_#090b10]"
      aria-hidden="true"
    >
      <path
        d="M1 0h2v1h1V0h2v1h1v2H6v1H5v1H4v1H3V5H2V4H1V3H0V1h1V0z"
        fill="#090b10"
      />
      {filled ? (
        <>
          <rect x="1" y="1" width="2" height="2" fill="#ef4444" />
          <rect x="4" y="1" width="2" height="2" fill="#ef4444" />
          <rect x="2" y="2" width="3" height="2" fill="#dc2626" />
          <rect x="3" y="4" width="1" height="1" fill="#b91c1c" />
          <rect x="1" y="1" width="1" height="1" fill="#ffffff" />
          <rect x="4" y="1" width="1" height="1" fill="#fca5a5" />
        </>
      ) : (
        <>
          <rect x="1" y="1" width="2" height="2" fill="#1e293b" fillOpacity="0.72" />
          <rect x="4" y="1" width="2" height="2" fill="#1e293b" fillOpacity="0.72" />
          <rect x="2" y="2" width="3" height="2" fill="#0f172a" fillOpacity="0.72" />
          <rect x="3" y="4" width="1" height="1" fill="#0f172a" fillOpacity="0.72" />
        </>
      )}
    </svg>
  );
}

export function CoinSpriteIcon({ scale = 1 }: { scale?: number }) {
  const size = 16 * scale;
  return (
    <div
      className="pixel-img shrink-0"
      style={{
        width: size,
        height: size,
        backgroundImage: 'url(/assets/sprites/coin.png)',
        backgroundSize: `${192 * scale}px ${16 * scale}px`,
        backgroundPosition: '0px 0px',
        backgroundRepeat: 'no-repeat',
      }}
      aria-hidden="true"
    />
  );
}

export function FruitSpriteIcon({ scale = 1, frame = 12 }: { scale?: number; frame?: number }) {
  const col = frame % 4;
  const row = Math.floor(frame / 4);
  const size = 16 * scale;
  return (
    <div
      className="pixel-img shrink-0"
      style={{
        width: size,
        height: size,
        backgroundImage: 'url(/assets/sprites/fruit.png)',
        backgroundSize: `${64 * scale}px ${64 * scale}px`,
        backgroundPosition: `${-col * 16 * scale}px ${-row * 16 * scale}px`,
        backgroundRepeat: 'no-repeat',
      }}
      aria-hidden="true"
    />
  );
}

export function KnightSpriteIcon({
  scale = 1.5,
  pose = 'idle',
}: {
  scale?: number;
  pose?: 'idle' | 'fallen';
}) {
  // knight.png is 256x256 (8x8 grid of 32x32). Frame 0 = idle (col 0, row 0). Frame 59 = fallen (col 3, row 7).
  const frame = pose === 'fallen' ? 59 : 0;
  const col = frame % 8;
  const row = Math.floor(frame / 8);
  const size = 32 * scale;
  return (
    <div
      className="pixel-img shrink-0 drop-shadow-[0_2px_0_#090b10]"
      style={{
        width: size,
        height: size,
        backgroundImage: 'url(/assets/sprites/knight.png)',
        backgroundSize: `${256 * scale}px ${256 * scale}px`,
        backgroundPosition: `${-col * 32 * scale}px ${-row * 32 * scale}px`,
        backgroundRepeat: 'no-repeat',
      }}
      aria-hidden="true"
    />
  );
}

export function SlimeSpriteIcon({
  variant = 'green',
  scale = 1.5,
}: {
  variant?: 'green' | 'purple';
  scale?: number;
}) {
  // slime_*.png is 96x72 (4x3 grid of 24x24). Frame 4 (col 0, row 1) is the standing slime.
  const size = 24 * scale;
  return (
    <div
      className="pixel-img shrink-0 drop-shadow-[0_2px_0_#090b10]"
      style={{
        width: size,
        height: size,
        backgroundImage: `url(/assets/sprites/slime_${variant}.png)`,
        backgroundSize: `${96 * scale}px ${72 * scale}px`,
        backgroundPosition: `0px ${-24 * scale}px`,
        backgroundRepeat: 'no-repeat',
      }}
      aria-hidden="true"
    />
  );
}
