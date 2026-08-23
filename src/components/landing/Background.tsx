"use client";

import { motion } from "framer-motion";
export function AnimatedBackground() {
  return (
    <div className="fixed inset-0 w-full h-full pointer-events-none z-0 overflow-hidden bg-[#050713]">
      {/* Layer 1: Dark gradient */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#0A0D25] via-[#050713] to-[#050713]" />

      {/* Layer 2: Slow-moving radial light */}
      <motion.div
        animate={{
          scale: [1, 1.2, 1],
          opacity: [0.3, 0.5, 0.3],
          x: ["-20%", "20%", "-20%"],
          y: ["-10%", "10%", "-10%"],
        }}
        transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-0 left-1/4 w-[1000px] h-[1000px] bg-blue-900/20 rounded-full blur-[120px] mix-blend-screen"
      />
      
      <motion.div
        animate={{
          scale: [1, 1.3, 1],
          opacity: [0.2, 0.4, 0.2],
          x: ["20%", "-20%", "20%"],
        }}
        transition={{ duration: 25, repeat: Infinity, ease: "easeInOut" }}
        className="absolute bottom-0 right-1/4 w-[800px] h-[800px] bg-purple-900/10 rounded-full blur-[150px] mix-blend-screen"
      />

      {/* Layer 4: Thin flowing lines */}
      <svg className="absolute inset-0 w-full h-full opacity-20" xmlns="http://www.w3.org/2000/svg">
        <motion.path
          d="M-100 200 Q 300 100 500 400 T 1200 300"
          stroke="url(#grad1)"
          strokeWidth="1"
          fill="none"
          animate={{ pathLength: [0, 1], opacity: [0, 1, 0] }}
          transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
        />
        <motion.path
          d="M0 600 Q 400 800 800 500 T 1500 600"
          stroke="url(#grad2)"
          strokeWidth="1"
          fill="none"
          animate={{ pathLength: [0, 1], opacity: [0, 1, 0] }}
          transition={{ duration: 20, repeat: Infinity, ease: "linear", delay: 5 }}
        />
        <defs>
          <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#6D7CFF" stopOpacity="0" />
            <stop offset="50%" stopColor="#6D7CFF" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="grad2" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0" />
            <stop offset="50%" stopColor="#6D7CFF" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0" />
          </linearGradient>
        </defs>
      </svg>
      
      {/* Noise overlay for texture */}
      <div className="absolute inset-0 opacity-[0.03] mix-blend-overlay pointer-events-none bg-[url('https://grainy-gradients.vercel.app/noise.svg')]" />
    </div>
  );
}
