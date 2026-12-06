import { useEffect, useState } from 'react';

export interface ViewportFrame {
  width: number;
  height: number;
  isNarrow: boolean;
  isUltraNarrow: boolean;
  isCompactHeight: boolean;
  isUltraShort: boolean;
  isPortrait: boolean;
  isLandscapePhone: boolean;
  controlScale: number;
}

function readViewportDimensions(): { width: number; height: number } {
  if (typeof window === 'undefined') {
    return { width: 1280, height: 720 };
  }
  const vv = window.visualViewport;
  const width = Math.max(240, Math.round(vv?.width ?? window.innerWidth ?? 1280));
  const height = Math.max(240, Math.round(vv?.height ?? window.innerHeight ?? 720));
  return { width, height };
}

function computeFrame(width: number, height: number): ViewportFrame {
  const isNarrow = width < 640;
  const isUltraNarrow = width < 420;
  const isCompactHeight = height < 620;
  const isUltraShort = height < 460;
  const isPortrait = height > width;
  const isLandscapePhone = width < 940 && height < 520;

  const widthFactor = width < 480 ? width / 480 : 1;
  const heightFactor = height < 560 ? height / 560 : 1;
  const controlScale = Math.max(0.76, Math.min(1, Math.min(widthFactor, heightFactor)));

  return {
    width,
    height,
    isNarrow,
    isUltraNarrow,
    isCompactHeight,
    isUltraShort,
    isPortrait,
    isLandscapePhone,
    controlScale,
  };
}

export function useViewportFrame(): ViewportFrame {
  const [frame, setFrame] = useState<ViewportFrame>(() => {
    const { width, height } = readViewportDimensions();
    return computeFrame(width, height);
  });

  useEffect(() => {
    let rafId = 0;
    const handleResize = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const { width, height } = readViewportDimensions();
        setFrame((prev) => {
          if (prev.width === width && prev.height === height) return prev;
          return computeFrame(width, height);
        });
      });
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    window.visualViewport?.addEventListener('resize', handleResize);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      window.visualViewport?.removeEventListener('resize', handleResize);
    };
  }, []);

  return frame;
}
