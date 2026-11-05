import { useRef, useState } from 'react';

// True if the touch starts inside something that already scrolls horizontally (e.g. the week/day
// strips), so dragging it keeps scrolling instead of navigating.
function inHorizontalScroller(el, root) {
  for (; el && el !== root; el = el.parentElement) {
    const ox = getComputedStyle(el).overflowX;
    if ((ox === 'auto' || ox === 'scroll') && el.scrollWidth > el.clientWidth) return true;
  }
  return false;
}

/**
 * Horizontal swipe navigation. `onSwipeRight` fires when the finger moves left → right, `onSwipeLeft`
 * right → left; a missing handler disables that direction. The gesture locks once clearly horizontal,
 * the content follows the finger, then slides out (past 1/4 of the width, or a quick flick) and the
 * handler runs, or snaps back. Spread `handlers` on a container that stays put and `style` on the
 * element that should move. While a gesture is on, `sign` is its direction (1 = finger moving right,
 * -1 = left, else 0): render the destination in an absolutely positioned element with `peekStyle`,
 * which keeps it glued to the moving element's edge, so it lands in place when the handler runs.
 */
export default function useSwipeNav({ onSwipeRight, onSwipeLeft }) {
  const start = useRef(null);
  const [dx, setDx] = useState(0);
  const [sign, setSign] = useState(0);
  const [animating, setAnimating] = useState(false);

  const onTouchStart = (e) => {
    if (animating || e.touches.length !== 1 || inHorizontalScroller(e.target, e.currentTarget)) {
      start.current = null;
      return;
    }
    const t = e.touches[0];
    start.current = { x: t.clientX, y: t.clientY, time: Date.now(), locked: false };
  };

  const onTouchMove = (e) => {
    const s = start.current;
    if (!s) return;
    const t = e.touches[0];
    const mx = t.clientX - s.x;
    const my = t.clientY - s.y;
    if (!s.locked) {
      if (Math.abs(mx) < 10 && Math.abs(my) < 10) return;
      const handler = mx > 0 ? onSwipeRight : onSwipeLeft;
      if (!handler || Math.abs(mx) < Math.abs(my) * 1.5) {
        start.current = null;
        return;
      }
      s.locked = true;
      s.sign = Math.sign(mx);
      setSign(s.sign);
    }
    setDx(s.sign > 0 ? Math.max(0, mx) : Math.min(0, mx));
  };

  const onTouchEnd = (e) => {
    const s = start.current;
    start.current = null;
    if (!s || !s.locked) return;
    const width = e.currentTarget.offsetWidth;
    const mx = ((e.changedTouches[0]?.clientX ?? s.x) - s.x) * s.sign;
    const fast = mx > 40 && mx / Math.max(1, Date.now() - s.time) > 0.5;
    setAnimating(true);
    if (mx > width / 4 || fast) {
      setDx(width * s.sign);
      const handler = s.sign > 0 ? onSwipeRight : onSwipeLeft;
      setTimeout(() => {
        handler();
        setDx(0);
        setSign(0);
        setAnimating(false);
      }, 180);
    } else {
      setDx(0);
      setTimeout(() => {
        setSign(0);
        setAnimating(false);
      }, 180);
    }
  };

  const transition = animating ? 'transform .18s ease-out' : 'none';
  const style = dx || animating ? { transform: `translateX(${dx}px)`, transition } : null;
  const peekStyle = { transform: `translateX(calc(${dx}px - ${sign * 100}%))`, transition };
  return { handlers: { onTouchStart, onTouchMove, onTouchEnd, onTouchCancel: onTouchEnd }, style, peekStyle, sign };
}
