import { useState } from 'react';

// Makes a row of many small buttons one stop for the Tab key; the arrow keys move
// between them. Put `getProps(index)` on each button, all in the same parent.
export function useArrowKeys(count) {
  const [active, setActive] = useState(count - 1);
  const current = Math.min(active, count - 1);

  const handleKeyDown = (e) => {
    const target = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: count - 1 }[e.key];
    if (target === undefined || target < 0 || target >= count) return;
    e.preventDefault();
    setActive(target);
    e.currentTarget.parentElement.querySelectorAll(':scope > button')[target].focus();
  };

  return (index) => ({
    tabIndex: index === current ? 0 : -1,
    onFocus: () => setActive(index),
    onKeyDown: handleKeyDown,
  });
}
