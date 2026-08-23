"use client";

import { motion } from "framer-motion";
import { Brain, Menu, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function Navigation() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <motion.nav
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.1, ease: "easeOut" }}
        className="fixed top-6 left-1/2 -translate-x-1/2 w-[90%] max-w-6xl z-50 glass-nav px-6 py-4 flex items-center justify-between"
      >
        <Link href="/" className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-primary to-secondary flex items-center justify-center">
            <Brain className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-bold tracking-widest text-white">LIFEOS <span className="text-primary font-light">AI</span></span>
        </Link>

        {/* Desktop Nav */}
        <div className="hidden md:flex items-center gap-8 text-sm font-medium text-white/65">
          <Link href="#dashboard" className="hover:text-white transition">Dashboard</Link>
          <Link href="#simulator" className="hover:text-white transition">Future Simulator</Link>
          <Link href="#careertwin" className="hover:text-white transition">Career Twin</Link>
          <Link href="#roadmap" className="hover:text-white transition">Roadmap</Link>
          <Link href="#opportunities" className="hover:text-white transition">Opportunities</Link>
        </div>

        <div className="hidden md:flex items-center gap-6">
          <Link href="#mentor" className="text-sm font-medium text-white/65 hover:text-white transition">
            AI Mentor
          </Link>
          <Button variant="ghost" className="text-white hover:bg-white/10 hover:text-white rounded-full px-6">
            Profile
          </Button>
        </div>

        {/* Mobile Toggle */}
        <button className="md:hidden text-white" onClick={() => setIsOpen(!isOpen)}>
          {isOpen ? <X /> : <Menu />}
        </button>
      </motion.nav>

      {/* Mobile Nav Overlay */}
      {isOpen && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 z-40 bg-[#050713]/95 backdrop-blur-xl flex flex-col items-center justify-center gap-8 md:hidden"
        >
          <Link href="#dashboard" onClick={() => setIsOpen(false)} className="text-2xl text-white">Dashboard</Link>
          <Link href="#simulator" onClick={() => setIsOpen(false)} className="text-2xl text-white">Future Simulator</Link>
          <Link href="#careertwin" onClick={() => setIsOpen(false)} className="text-2xl text-white">Career Twin</Link>
          <Link href="#roadmap" onClick={() => setIsOpen(false)} className="text-2xl text-white">Roadmap</Link>
          <Link href="#opportunities" onClick={() => setIsOpen(false)} className="text-2xl text-white">Opportunities</Link>
        </motion.div>
      )}
    </>
  );
}
