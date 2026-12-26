import { useEffect, useRef } from 'react';

export default function CursorEffects() {
  const glowRef = useRef(null);
  const dotRef = useRef(null);
  const popupRef = useRef(null);

  useEffect(() => {
    if (window.matchMedia('(pointer: coarse), (prefers-reduced-motion: reduce)').matches) return undefined;

    let frameId = 0;
    let targetX = -100;
    let targetY = -100;
    let glowX = -100;
    let glowY = -100;

    const render = () => {
      glowX += (targetX - glowX) * 0.16;
      glowY += (targetY - glowY) * 0.16;
      if (glowRef.current) {
        glowRef.current.style.transform = `translate3d(${glowX}px, ${glowY}px, 0)`;
      }
      frameId = window.requestAnimationFrame(render);
    };

    const updatePointer = (event) => {
      targetX = event.clientX;
      targetY = event.clientY;
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0)`;
      }

      const interactive = event.target.closest(
        'button, a, [role="button"], input, select, textarea, [data-cursor]'
      );

      if (popupRef.current) {
        if (interactive) {
          const explicitLabel = interactive.getAttribute('data-cursor');
          const ariaLabel = interactive.getAttribute('aria-label');
          const text = (explicitLabel || ariaLabel || interactive.textContent || '').replace(/\s+/g, ' ').trim();
          const label = text.length > 36 ? `${text.slice(0, 33)}...` : text;

          popupRef.current.textContent = label;
          const popupWidth = Math.min(220, label.length * 7 + 20);
          const popupX = Math.min(event.clientX + 18, window.innerWidth - popupWidth - 12);
          const popupY = Math.min(event.clientY + 18, window.innerHeight - 44);
          popupRef.current.style.transform = `translate3d(${Math.max(12, popupX)}px, ${Math.max(12, popupY)}px, 0)`;
          popupRef.current.classList.add('is-visible');
        } else {
          popupRef.current.classList.remove('is-visible');
        }
      }
    };

    const createRipple = (event) => {
      const interactive = event.target.closest('button, a, [role="button"]');
      if (!interactive) return;

      const rect = interactive.getBoundingClientRect();
      const ripple = document.createElement('span');
      ripple.className = 'cw-click-ripple';
      ripple.style.left = `${event.clientX - rect.left}px`;
      ripple.style.top = `${event.clientY - rect.top}px`;
      interactive.appendChild(ripple);
      window.setTimeout(() => ripple.remove(), 650);
    };

    const hidePointer = () => {
      if (glowRef.current) glowRef.current.classList.remove('is-visible');
      if (dotRef.current) dotRef.current.classList.remove('is-visible');
      popupRef.current?.classList.remove('is-visible');
    };

    const showPointer = () => {
      if (glowRef.current) glowRef.current.classList.add('is-visible');
      if (dotRef.current) dotRef.current.classList.add('is-visible');
    };

    window.addEventListener('mousemove', updatePointer, { passive: true });
    window.addEventListener('mousedown', createRipple, { passive: true });
    document.documentElement.addEventListener('mouseenter', showPointer);
    document.documentElement.addEventListener('mouseleave', hidePointer);
    frameId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener('mousemove', updatePointer);
      window.removeEventListener('mousedown', createRipple);
      document.documentElement.removeEventListener('mouseenter', showPointer);
      document.documentElement.removeEventListener('mouseleave', hidePointer);
    };
  }, []);

  return (
    <>
      <div ref={glowRef} className="cw-cursor-glow" aria-hidden="true" />
      <div ref={dotRef} className="cw-cursor-dot" aria-hidden="true" />
      <div ref={popupRef} className="cw-cursor-popup" role="presentation" aria-hidden="true" />
    </>
  );
}
