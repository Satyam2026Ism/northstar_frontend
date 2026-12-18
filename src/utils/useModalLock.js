'use client';

import { useEffect } from 'react';

let activeOverlayCount = 0;

/**
 * Coordinates fullscreen overlays across pages:
 * - Suppresses third-party floating widgets while an overlay is open
 * - Supports closing on Escape key
 */
export function useModalLock(isOpen, onClose) {
  useEffect(() => {
    if (!isOpen) return undefined;

    activeOverlayCount += 1;
    document.body.classList.add('northstar-overlay-open');

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      activeOverlayCount = Math.max(0, activeOverlayCount - 1);
      if (activeOverlayCount === 0) {
        document.body.classList.remove('northstar-overlay-open');
      }
    };
  }, [isOpen, onClose]);
}
