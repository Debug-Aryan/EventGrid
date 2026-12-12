import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

const LERP_SPEED = 12;
const STOP_THRESHOLD_PX = 0.5;

function canScrollInDirection(element, deltaY) {
  if (deltaY < 0) {
    return element.scrollTop > 0;
  }
  if (deltaY > 0) {
    return element.scrollTop + element.clientHeight < element.scrollHeight - 1;
  }
  return false;
}

function hasScrollableAncestor(target, deltaY) {
  let node = target instanceof Element ? target : null;

  while (node && node !== document.body && node !== document.documentElement) {
    const role = node.getAttribute('role');
    if (role === 'listbox' || role === 'dialog') {
      return true;
    }

    if (node.tagName === 'TEXTAREA') {
      if (node.scrollHeight > node.clientHeight + 1 && canScrollInDirection(node, deltaY)) {
        return true;
      }
    }

    const style = window.getComputedStyle(node);
    const overflowY = style.overflowY;
    if (
      (overflowY === 'auto' || overflowY === 'scroll') &&
      node.scrollHeight > node.clientHeight + 1 &&
      canScrollInDirection(node, deltaY)
    ) {
      return true;
    }

    node = node.parentElement;
  }

  return false;
}

function normalizeWheelDelta(event) {
  if (event.deltaMode === 1) {
    return event.deltaY * 16;
  }
  if (event.deltaMode === 2) {
    return event.deltaY * window.innerHeight;
  }
  return event.deltaY;
}

/**
 * Enables smooth wheel-scroll interpolation and smooth scroll-to-top on route navigation.
 */
export default function SmoothScroll() {
  const { pathname } = useLocation();
  const rafIdRef = useRef(null);
  const currentYRef = useRef(0);
  const targetYRef = useRef(0);
  const lastTimeRef = useRef(0);
  const isAnimatingRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return undefined;
    }

    const prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      return undefined;
    }

    currentYRef.current = window.scrollY;
    targetYRef.current = window.scrollY;

    const stopAnimation = () => {
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      isAnimatingRef.current = false;
    };

    const tick = (now) => {
      const dt = lastTimeRef.current ? Math.min((now - lastTimeRef.current) / 1000, 0.05) : 1 / 60;
      lastTimeRef.current = now;

      const diff = targetYRef.current - currentYRef.current;
      if (Math.abs(diff) <= STOP_THRESHOLD_PX) {
        currentYRef.current = targetYRef.current;
        window.scrollTo({ top: targetYRef.current, behavior: 'instant' });
        stopAnimation();
        return;
      }

      const factor = 1 - Math.exp(-LERP_SPEED * dt);
      currentYRef.current += diff * factor;
      window.scrollTo({ top: currentYRef.current, behavior: 'instant' });

      rafIdRef.current = window.requestAnimationFrame(tick);
    };

    const handleWheel = (event) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.deltaY === 0) {
        return;
      }

      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );
      if (maxScroll <= 1) {
        return;
      }

      const deltaY = normalizeWheelDelta(event);
      if (hasScrollableAncestor(event.target, deltaY)) {
        return;
      }

      event.preventDefault();

      if (!isAnimatingRef.current) {
        currentYRef.current = window.scrollY;
        targetYRef.current = window.scrollY;
      }

      targetYRef.current = Math.min(Math.max(0, targetYRef.current + deltaY), maxScroll);

      if (!isAnimatingRef.current) {
        isAnimatingRef.current = true;
        lastTimeRef.current = 0;
        rafIdRef.current = window.requestAnimationFrame(tick);
      }
    };

    const handleNativeScroll = () => {
      if (!isAnimatingRef.current) {
        currentYRef.current = window.scrollY;
        targetYRef.current = window.scrollY;
      }
    };

    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('scroll', handleNativeScroll, { passive: true });

    return () => {
      stopAnimation();
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('scroll', handleNativeScroll);
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.scrollTo !== 'function') {
      return;
    }

    if (rafIdRef.current !== null) {
      window.cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    isAnimatingRef.current = false;
    currentYRef.current = 0;
    targetYRef.current = 0;

    try {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      // Ignore in test environments without full scrollTo options support
    }
  }, [pathname]);

  return null;
}
