"use client";

import { AnimatedBackground } from "@/components/landing/Background";
import { Navigation } from "@/components/landing/Navigation";
import { Hero } from "@/components/landing/Hero";

export default function LandingPage() {
  return (
    <main className="relative min-h-screen selection:bg-primary/30">
      <AnimatedBackground />
      <Navigation />
      
      {/* Spacer for navigation */}
      <div className="h-24" />
      
      <Hero />
      
      {/* Sections to be added: Future Simulator, Career Twin, etc. */}
      {/* We will add placeholders here for the cinematic scroll experience */}
      <section className="min-h-screen relative z-10 flex items-center justify-center border-t border-white/5 bg-gradient-to-b from-transparent to-[#050713]">
        <div className="text-center">
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">What could your future look like?</h2>
          <p className="text-white/60 text-lg">Explore different paths before you commit to one.</p>
          <div className="mt-12 glass p-8 inline-block text-white/40 font-mono text-sm">
            [Future Simulator Interface Loading...]
          </div>
        </div>
      </section>

      <section className="min-h-screen relative z-10 flex items-center justify-center border-t border-white/5 bg-[#050713]">
        <div className="text-center">
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">Meet your Career Twin.</h2>
          <div className="mt-12 glass p-8 inline-block text-white/40 font-mono text-sm">
            [Career Twin Interface Loading...]
          </div>
        </div>
      </section>
      
      {/* Final CTA */}
      <section className="py-40 relative z-10 flex items-center justify-center border-t border-white/5">
        <div className="text-center max-w-2xl px-6">
          <h2 className="text-4xl md:text-6xl font-bold text-white mb-6">Your future is waiting to be explored.</h2>
          <p className="text-white/60 text-lg mb-10">Build your Career Twin. Simulate your path. Take your next step.</p>
          <button className="h-14 px-8 bg-white hover:bg-white/90 text-black rounded-full text-base font-medium transition">
            Start Building My Future
          </button>
        </div>
      </section>

      <footer className="relative z-10 border-t border-white/5 py-12 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="text-white font-bold tracking-widest text-lg">LIFEOS <span className="text-primary font-light">AI</span></div>
          <div className="flex gap-6 text-sm text-white/60">
            <span>Future Simulator</span>
            <span>Career Twin</span>
            <span>Roadmap</span>
            <span>Opportunities</span>
            <span>Projects</span>
            <span>AI Mentor</span>
          </div>
          <div className="flex gap-6 text-sm text-white/40">
            <span>Privacy</span>
            <span>Terms</span>
            <span>Contact</span>
          </div>
        </div>
      </footer>
    </main>
  );
}
