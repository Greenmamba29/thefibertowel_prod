import { motion, useScroll, useTransform, useSpring } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Sparkles, Activity, Cpu, Battery, Play, ArrowDown } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';

const PRODUCTS = [
  { 
    id: 1, 
    name: 'Horizon Black', 
    price: '$45.00', 
    desc: 'Matte black finish. Self-cleaning matrix.',
    image: '/assets/images/product_horizon_black.png'
  },
  { 
    id: 2, 
    name: 'Titanium Silver', 
    price: '$55.00', 
    desc: 'Reflective alloy weave. Bacteria sensing.',
    image: '/assets/images/product_titanium_silver.png'
  },
  { 
    id: 3, 
    name: 'Carbon Edge', 
    price: '$65.00', 
    desc: 'Carbon fiber reinforced. Heavy duty.',
    image: '/assets/images/product_carbon_edge.png'
  }
];

export default function Home() {
  const [scrolled, setScrolled] = useState(false);
  const containerRef = useRef(null);

  const { scrollY } = useScroll();
  const heroY = useTransform(scrollY, [0, 500], [0, 150]);
  const heroOpacity = useTransform(scrollY, [0, 300], [1, 0]);
  const scale = useTransform(scrollY, [0, 300], [1, 1.1]);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <main className="min-h-screen bg-[#0F0F0F] text-[#F9F9F9] overflow-hidden" ref={containerRef}>
      
      {/* 1. HERO SECTION */}
      <section className="relative h-screen w-full flex flex-col justify-center items-center overflow-hidden">
        {/* Parallax Background */}
        <motion.div 
          className="absolute inset-0 z-0"
          style={{ y: heroY, scale }}
        >
          <img 
            src="/assets/images/hero_bg.png" 
            alt="FiberTowel Hero" 
            className="w-full h-full object-cover opacity-60"
            onError={(e) => { e.target.style.display = 'none'; }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0F0F0F] via-[#0F0F0F]/40 to-transparent" />
          <div className="absolute inset-0 bg-radial-gradient from-transparent to-[#0F0F0F]/80" />
        </motion.div>

        <motion.div 
          className="relative z-10 text-center max-w-5xl px-6"
          style={{ opacity: heroOpacity }}
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: "easeOut" }}
        >
          <motion.h1 
            className="font-heading text-6xl md:text-9xl font-bold tracking-tighter mb-6 bg-clip-text text-transparent bg-gradient-to-b from-white to-gray-500"
            initial={{ clipPath: 'inset(0 100% 0 0)' }}
            animate={{ clipPath: 'inset(0 0% 0 0)' }}
            transition={{ duration: 1.5, ease: [0.22, 1, 0.36, 1] }}
          >
            Meet the Future<br />of Hygiene
          </motion.h1>
          <motion.p 
            className="text-xl md:text-2xl text-gray-300 font-light tracking-wide mb-10 max-w-2xl mx-auto"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8, duration: 1 }}
          >
            Precision-engineered fiber matrix with integrated AI diagnostics.
          </motion.p>
          
          <motion.div 
            className="flex flex-col sm:flex-row items-center justify-center gap-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.2, duration: 0.8 }}
          >
            <Link to="/products" className="group relative px-8 py-4 bg-[#1B4DFF] text-white font-bold tracking-widest uppercase text-sm hover:bg-[#1B4DFF]/80 transition-all duration-300 rounded-sm overflow-hidden">
              <span className="relative z-10">Explore Collection</span>
              <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
            </Link>
            <button className="flex items-center gap-3 text-sm font-mono tracking-widest uppercase text-gray-400 hover:text-white transition-colors group">
              <div className="w-10 h-10 rounded-full border border-gray-600 flex items-center justify-center group-hover:border-white transition-colors">
                <Play className="w-4 h-4 fill-current" />
              </div>
              Watch Film
            </button>
          </motion.div>
        </motion.div>

        {/* Scroll Indicator */}
        <motion.div 
          className="absolute bottom-10 left-1/2 -translate-x-1/2"
          animate={{ opacity: scrolled ? 0 : 1 }}
          transition={{ duration: 0.5 }}
        >
          <div className="flex flex-col items-center gap-2">
            <span className="text-[10px] uppercase tracking-[0.2em] text-gray-500">Scroll</span>
            <motion.div 
              animate={{ y: [0, 10, 0] }}
              transition={{ repeat: Infinity, duration: 2 }}
            >
              <ArrowDown className="w-4 h-4 text-gray-500" />
            </motion.div>
          </div>
        </motion.div>
      </section>

      {/* 2. BRAND STORY SECTION - "Build Up" Effect */}
      <section className="py-32 px-6 bg-[#0F0F0F] relative overflow-hidden">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-16 items-center relative z-10">
          <motion.div 
            className="space-y-8"
            initial={{ opacity: 0, x: -50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.8 }}
          >
            <motion.div 
              className="w-16 h-0.5 bg-[#1B4DFF]" 
              initial={{ width: 0 }}
              whileInView={{ width: 64 }}
              transition={{ duration: 1, delay: 0.5 }}
            />
            <h2 className="font-heading text-4xl md:text-5xl font-bold leading-tight">
              Engineered for <br /><span className="text-gray-500">Perfection.</span>
            </h2>
            <p className="text-lg text-gray-400 leading-relaxed font-light">
              Born from a necessity for absolute cleanliness in clean-room environments. 
              We reimagined the humble towel as a precision instrument. 
              Integrating conductive nano-fibers with AI-driven surface analysis, 
              The FiberTowel isn't just a cleaning tool—it's an intelligent hygiene system.
            </p>
            
            <div className="grid grid-cols-2 gap-8 pt-8 border-t border-gray-800">
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
              >
                <h4 className="font-mono text-2xl font-bold text-white">500+</h4>
                <p className="text-xs uppercase tracking-wider text-gray-500 mt-1">Wash Cycles</p>
              </motion.div>
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6 }}
              >
                <h4 className="font-mono text-2xl font-bold text-white">0.3μm</h4>
                <p className="text-xs uppercase tracking-wider text-gray-500 mt-1">Particle Capture</p>
              </motion.div>
            </div>
          </motion.div>

          <motion.div 
            className="relative aspect-[4/5] bg-gray-900 border border-gray-800 group"
            initial={{ opacity: 0, scale: 0.9, rotate: 2 }}
            whileInView={{ opacity: 1, scale: 1, rotate: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 1, ease: "easeOut" }}
          >
             <div className="absolute inset-0 bg-gradient-to-br from-gray-800 to-black opacity-50" />
             <div className="absolute inset-0 flex items-center justify-center">
                <Sparkles className="w-24 h-24 text-gray-700 opacity-20 group-hover:opacity-40 transition-opacity duration-500" />
             </div>
             {/* "Blueprint" overlay effect */}
             <div className="absolute inset-0 border-[0.5px] border-white/5 m-4 pointer-events-none" />
             <div className="absolute top-8 right-8 font-mono text-[10px] text-gray-500">FT-X9 PROTO</div>
          </motion.div>
        </div>
      </section>

      {/* 3. FEATURES/PILLARS SECTION - Staggered Reveal */}
      <section className="py-32 px-6 bg-[#141414]">
        <div className="max-w-7xl mx-auto">
          <motion.div 
            className="grid grid-cols-1 md:grid-cols-3 gap-12"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
            variants={{
              hidden: { opacity: 0 },
              visible: {
                opacity: 1,
                transition: {
                  staggerChildren: 0.3
                }
              }
            }}
          >
            
            {/* Pillar 1 */}
            <motion.div variants={{ hidden: { opacity: 0, y: 50 }, visible: { opacity: 1, y: 0 } }} className="group space-y-6">
              <div className="aspect-video bg-black border border-gray-800 overflow-hidden relative">
                <img 
                  src="/assets/images/feature_display.png" 
                  alt="Display" 
                  className="w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-700"
                  onError={(e) => e.target.style.display = 'none'}
                />
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <Activity className="w-12 h-12 text-[#1B4DFF] opacity-80" />
                </div>
              </div>
              <h3 className="font-heading text-2xl font-bold">Smart Surface Display</h3>
              <p className="text-sm text-gray-400 leading-relaxed">
                Discreet information layered into the fiber weave. Check surface cleanliness status instantly with UV-reactive indicators.
              </p>
            </motion.div>

            {/* Pillar 2 */}
            <motion.div variants={{ hidden: { opacity: 0, y: 50 }, visible: { opacity: 1, y: 0 } }} className="group space-y-6">
              <div className="aspect-video bg-black border border-gray-800 overflow-hidden relative flex items-center justify-center">
                <Cpu className="w-16 h-16 text-gray-700 group-hover:text-white transition-colors duration-500" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1B4DFF]/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              </div>
              <h3 className="font-heading text-2xl font-bold">AI Usage Assistant</h3>
              <p className="text-sm text-gray-400 leading-relaxed">
                Instant, hands-free interaction. The FiberTowel app tracks usage patterns and suggests optimal wash intervals.
              </p>
            </motion.div>

            {/* Pillar 3 */}
            <motion.div variants={{ hidden: { opacity: 0, y: 50 }, visible: { opacity: 1, y: 0 } }} className="group space-y-6">
              <div className="aspect-video bg-black border border-gray-800 overflow-hidden relative flex items-center justify-center">
                <Battery className="w-16 h-16 text-gray-700 group-hover:text-[#1B4DFF] transition-colors duration-500" />
              </div>
              <h3 className="font-heading text-2xl font-bold">All-Day Performance</h3>
              <p className="text-sm text-gray-400 leading-relaxed">
                Optimized longevity. Lightweight construction with reinforced nano-edges guarantees performance through double shifts.
              </p>
            </motion.div>

          </motion.div>
        </div>
      </section>

      {/* 4. PRODUCT SHOWCASE SECTION - Cards Lift Up */}
      <section className="py-32 px-6 bg-[#0F0F0F]">
        <div className="max-w-7xl mx-auto">
          <div className="flex justify-between items-end mb-16">
            <motion.h2 
              className="font-heading text-4xl font-bold"
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              The Collection
            </motion.h2>
            <Link to="/products" className="text-sm uppercase tracking-widest text-gray-500 hover:text-white transition-colors">
              View All Specs
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {PRODUCTS.map((product, i) => (
              <motion.div 
                key={product.id}
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.2, duration: 0.6 }}
              >
                <Link to={`/products`} className="group block">
                  <div className="relative aspect-[3/4] bg-[#141414] mb-6 overflow-hidden border border-gray-800 group-hover:border-gray-600 transition-colors duration-300">
                     <img 
                      src={product.image}
                      alt={product.name}
                      className="w-full h-full object-cover opacity-80 group-hover:scale-105 group-hover:opacity-100 transition-all duration-700"
                      onError={(e) => {
                        e.target.style.display = 'none'; 
                        e.target.parentNode.classList.add('flex', 'items-center', 'justify-center');
                        e.target.parentNode.innerHTML = `<span class="text-gray-700 font-heading text-2xl uppercase">${product.name}</span>`;
                      }}
                    />
                    <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-black/80 to-transparent translate-y-full group-hover:translate-y-0 transition-transform duration-300">
                      <span className="text-[#1B4DFF] text-xs uppercase tracking-wider font-bold">View Details</span>
                    </div>
                  </div>
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-heading text-xl font-bold mb-1">{product.name}</h3>
                      <p className="text-xs text-gray-500">{product.desc}</p>
                    </div>
                    <span className="font-mono text-sm text-gray-400">{product.price}</span>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. CALL TO ACTION SECTION */}
      <section className="py-32 px-6 bg-[#141414] border-t border-gray-900">
        <div className="max-w-xl mx-auto text-center">
          <motion.h2 
            className="font-heading text-4xl md:text-5xl font-bold mb-6"
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            Stay Ahead
          </motion.h2>
          <p className="text-gray-400 mb-10 font-light">
            Join the waitlist for the next generation of intelligent textiles. 
            Get early access to firmware updates and new weave patterns.
          </p>
          
          <form className="flex flex-col sm:flex-row gap-4" onSubmit={(e) => e.preventDefault()}>
            <input 
              type="email" 
              placeholder="ENTER EMAIL ADDRESS" 
              className="flex-1 bg-transparent border-b border-gray-700 py-3 px-2 text-white placeholder-gray-600 focus:outline-none focus:border-[#1B4DFF] transition-colors font-mono text-sm"
            />
            <button className="bg-[#1B4DFF] text-white px-8 py-3 text-sm font-bold uppercase tracking-widest hover:bg-[#1B4DFF]/90 transition-colors">
              Join
            </button>
          </form>
        </div>
      </section>

    </main>
  );
}
