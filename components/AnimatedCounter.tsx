
import React, { useState, useEffect } from 'react';

interface AnimatedCounterProps {
  endValue: number;
  duration?: number;
}

const AnimatedCounter: React.FC<AnimatedCounterProps> = ({ endValue, duration = 1500 }) => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let startTime: number | null = null;
    const animationFrame = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const progress = timestamp - startTime;
      const currentCount = Math.min(Math.ceil((progress / duration) * endValue), endValue);
      setCount(currentCount);

      if (progress < duration) {
        requestAnimationFrame(animationFrame);
      }
    };
    requestAnimationFrame(animationFrame);
    
    // Cleanup function
    return () => {
        startTime = null;
    };
  }, [endValue, duration]);

  return <span className="text-4xl font-bold">{count.toLocaleString()}</span>;
};

export default AnimatedCounter;
