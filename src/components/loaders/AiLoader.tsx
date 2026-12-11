"use client";

import { useEffect, useState } from "react";

const messages = [
  "Understanding your travel preferences...",
  "Analyzing destinations and routes...",
  "Evaluating budget and duration...",
  "Scanning seasonal conditions...",
  "Matching experiences to your interests...",
  "Optimizing travel flow...",
  "Selecting must-see attractions...",
  "Balancing relaxation and exploration...",
  "Crafting day-by-day itinerary...",
  "Refining logistics and timing...",
  "Adding local insights...",
  "Finalizing your personalized plan...",
];

const AiLoader = () => {
  const [index, setIndex] = useState(0);

  // Rotate text every 1.5 seconds. Visibility is fully parent-controlled
  // now (the results page only mounts this while status === 'connecting')
  // — there is no internal auto-hide timer.
  useEffect(() => {
    const messageInterval = setInterval(() => {
      setIndex((prev) => (prev + 1) % messages.length);
    }, 1.5 * 1000);

    return () => clearInterval(messageInterval);
  }, []);

  return (
    <div className="fixed top-0 left-0 z-50 flex h-dvh w-dvw items-center justify-center bg-linear-to-br from-[#f6f4ef] via-white to-sky-50 px-4 text-slate-800 font-raleway">
      <div className="flex max-w-xl flex-col items-center gap-6 text-center sm:flex-row sm:gap-8 sm:text-left">
        <div className="spinner">
          <div></div>
          <div></div>
          <div></div>
          <div></div>
          <div></div>
          <div></div>
        </div>

        <h1
          key={index}
          className="max-w-sm text-base font-semibold text-transparent bg-clip-text bg-linear-to-r from-teal-600 via-sky-600 to-indigo-600 animate-fade-in-out sm:text-xl lg:text-3xl"
        >
          {messages[index]}
        </h1>
      </div>
    </div>
  );
};

export default AiLoader;
