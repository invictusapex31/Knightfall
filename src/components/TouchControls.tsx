import { useEffect, useState } from 'react';
import { inputBridge, VirtualPadState } from '../game/systems/InputManager';

function TouchBtn({
  label,
  control,
  className = '',
}: {
  label: string;
  control: keyof VirtualPadState;
  className?: string;
}) {
  const [pressed, setPressed] = useState(false);

  const setDown = (down: boolean) => {
    setPressed(down);
    inputBridge.setButton(control, down);
  };

  return (
    <button
      type="button"
      onPointerDown={(e) => {
        e.preventDefault();
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        setDown(true);
      }}
      onPointerUp={(e) => {
        e.preventDefault();
        setDown(false);
      }}
      onPointerCancel={() => setDown(false)}
      onContextMenu={(e) => e.preventDefault()}
      className={`pixel-btn select-none touch-none flex items-center justify-center text-xs pixel-font-bold ${
        pressed ? 'bg-amber-400 text-slate-950' : 'bg-slate-900/75 text-white'
      } ${className}`}
    >
      {label}
    </button>
  );
}

export function TouchControls() {
  const [isTouch, setIsTouch] = useState(false);
  const [isPortrait, setIsPortrait] = useState(false);

  useEffect(() => {
    const check = () => {
      const coarse =
        window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
      setIsTouch(coarse);
      setIsPortrait(window.innerHeight > window.innerWidth);
    };
    check();
    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', check);
    return () => {
      inputBridge.resetAll();
      window.removeEventListener('resize', check);
      window.removeEventListener('orientationchange', check);
    };
  }, []);

  if (!isTouch) return null;

  return (
    <>
      {isPortrait && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-30 pointer-events-none pixel-panel-dark px-3 py-1 text-[10px] text-amber-300 whitespace-nowrap">
          Rotate your device to landscape for the best view
        </div>
      )}

      <div
        className="fixed inset-x-0 bottom-0 z-25 pointer-events-none flex items-end justify-between px-4 pb-4"
        style={{
          paddingBottom: 'max(1rem, env(safe-area-inset-bottom))',
          paddingLeft: 'max(1rem, env(safe-area-inset-left))',
          paddingRight: 'max(1rem, env(safe-area-inset-right))',
        }}
      >
        {/* Left D-Pad */}
        <div className="flex items-center gap-3 pointer-events-auto opacity-85">
          <TouchBtn label="LEFT" control="left" className="w-14 h-14" />
          <TouchBtn label="RIGHT" control="right" className="w-14 h-14" />
        </div>

        {/* Right Action Buttons */}
        <div className="flex items-end gap-2.5 pointer-events-auto opacity-85">
          <TouchBtn label="ROLL" control="roll" className="w-12 h-12" />
          <TouchBtn label="ATK" control="attack" className="w-14 h-14" />
          <TouchBtn label="JUMP" control="jump" className="w-16 h-16" />
        </div>
      </div>
    </>
  );
}
