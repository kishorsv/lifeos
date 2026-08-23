"use client";

import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowRight, Activity } from "lucide-react";

export function Hero() {
  const transition = { duration: 1, ease: "easeOut" as const };

  return (
    <section className="relative min-h-screen flex items-center pt-24 pb-12 px-6 max-w-7xl mx-auto z-10">
      <div className="grid lg:grid-cols-2 gap-16 items-center w-full">
        {/* Left: Text Content */}
        <div>
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...transition, delay: 0.25 }}
            className="text-[clamp(42px,6vw,88px)] font-bold leading-[1.05] tracking-tight text-white mb-6"
          >
            Don&apos;t just plan your future.<br />
            <span className="text-gradient">Simulate it.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...transition, delay: 0.45 }}
            className="text-lg md:text-xl text-white/65 mb-10 max-w-lg leading-relaxed"
          >
            LIFEOS AI builds your personal career twin, maps the skills you need, and lets you explore different paths toward your goals.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...transition, delay: 0.65 }}
            className="flex flex-col sm:flex-row items-center gap-4"
          >
            <Button className="w-full sm:w-auto h-14 px-8 bg-primary hover:bg-primary/90 text-white rounded-full text-base font-medium glow">
              Build My Future
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
            <Button variant="outline" className="w-full sm:w-auto h-14 px-8 border-white/10 hover:bg-white/5 text-white rounded-full text-base font-medium bg-transparent">
              Explore Simulator
            </Button>
          </motion.div>
        </div>

        {/* Right: Future Projection Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 40 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ ...transition, delay: 0.85 }}
          className="relative"
        >
          {/* Floating Data Elements */}
          <FloatingData delay={1} className="-left-12 top-10" title="Skill Growth" value="+12%" />
          <FloatingData delay={1.2} className="-right-8 bottom-20" title="Opportunity Match" value="92%" />

          <div className="glass p-8 rounded-3xl relative overflow-hidden group border border-white/10 bg-[#111423]/60 backdrop-blur-xl">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary to-secondary opacity-50" />
            
            <div className="flex items-center justify-between mb-8">
              <span className="text-sm font-medium text-white/60 tracking-wider uppercase">Career Readiness</span>
              <span className="text-4xl font-light text-white flex items-center gap-2">
                78<span className="text-xl text-white/40">%</span>
              </span>
            </div>

            <div className="mb-8">
              <h3 className="text-xl font-medium text-white mb-2">AI / FULL-STACK ENGINEER</h3>
              <div className="flex items-center gap-4 text-sm">
                <span className="text-white/60">Current</span>
                <div className="flex-1 h-2 bg-white/10 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: "78%" }}
                    transition={{ duration: 1.5, delay: 1, ease: "easeOut" }}
                    className="h-full bg-gradient-to-r from-primary to-secondary rounded-full relative"
                  >
                    <div className="absolute top-0 right-0 w-4 h-full bg-white/50 blur-[2px]" />
                  </motion.div>
                </div>
                <span className="text-success">Target</span>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-black/40 border border-white/5 mb-8">
              <div className="flex items-center gap-3 mb-2">
                <Activity className="w-4 h-4 text-secondary" />
                <span className="text-sm font-medium text-white/80">Next Milestone</span>
              </div>
              <p className="text-sm text-white/60">Build 2 production-ready AI projects</p>
            </div>

            <div className="flex items-center justify-between text-xs text-white/40 font-mono">
              <span className="text-white">NOW</span>
              <span className="w-12 h-[1px] bg-white/10" />
              <span>30D</span>
              <span className="w-12 h-[1px] bg-white/10" />
              <span>90D</span>
              <span className="w-12 h-[1px] bg-white/10" />
              <span>180D</span>
              <span className="w-12 h-[1px] bg-white/10" />
              <span>1Y</span>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

function FloatingData({ delay, className, title, value }: { delay: number, className: string, title: string, value: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: [0, -10, 0] }}
      transition={{ 
        opacity: { duration: 0.8, delay }, 
        y: { duration: 6, repeat: Infinity, ease: "easeInOut", delay: delay } 
      }}
      className={`absolute z-20 glass px-4 py-3 rounded-2xl flex flex-col gap-1 border-white/10 bg-[#111423]/80 ${className}`}
    >
      <span className="text-lg font-semibold text-white leading-none">{value}</span>
      <span className="text-[10px] text-white/50 uppercase tracking-wider">{title}</span>
    </motion.div>
  );
}
