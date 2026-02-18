import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, Zap, ShieldCheck, Play, ArrowDown, Activity, Cpu, Battery } from 'lucide-react';
import { useState, useEffect } from 'react';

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

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <main className="min-h-screen bg-[#0F0F0F] text-[#F9F9F9] overflow-hidden">
      
      {/* 1. HERO SECTION */}
      <section className="relative h-screen w-full flex flex-col justify-center items-center overflow-hidden">
        {/* Background - using generated hero image or fallback to dark gradient */}
        <div className="absolute inset-0 z-0">
          <img 
            src="/assets/images/hero_bg.png" 
            alt="FiberTowel Hero" 
            className="w-full h-full object-cover opacity-60 scale-105 animate-pulse-slow"
            onError={(e) => {
              e.target.onerror = null;
              e.target.style.display = 'none'; // Fallback if image missing
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0F0F0F] via-[#0F0F0F]/40 to-transparent" />
          <div className="absolute inset-0 bg-radial-gradient from-transparent to-[#0F0F0F]/80" />
        </div>

        <div className="relative z-10 text-center max-w-4xl px-6 animate-fade-in">
          <h1 className="font-heading text-6xl md:text-8xl font-bold tracking-tighter mb-6 bg-clip-text text-transparent bg-gradient-to-b from-white to-gray-500">
            Meet the Future<br />of Hygiene
          </h1>
          <p className="text-xl md:text-2xl text-gray-300 font-light tracking-wide mb-10 max-w-2xl mx-auto">
            Precision-engineered fiber matrix with integrated AI diagnostics.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
            <Link to="/products" className="group relative px-8 py-4 bg-[#1B4DFF] text-white font-bold tracking-widest uppercase text-sm hover:bg-[#1B4DFF]/80 transition-all duration-300 rounded-sm">
              Explore Collection
              <div className="absolute inset-0 border border-white/20 group-hover:scale-105 transition-transform duration-300" />
            </Link>
            <button className="flex items-center gap-3 text-sm font-mono tracking-widest uppercase text-gray-400 hover:text-white transition-colors">
              <div className="w-10 h-10 rounded-full border border-gray-600 flex items-center justify-center group-hover:border-white">
                <Play className="w-4 h-4 fill-current" />
              </div>
              Watch Film
            </button>
          </div>
        </div>

        {/* Scroll Indicator */}
        <div className={`absolute bottom-10 left-1/2 -translate-x-1/2 transition-opacity duration-500 ${scrolled ? 'opacity-0' : 'opacity-100'}`}>
          <div className="flex flex-col items-center gap-2">
            <span className="text-[10px] uppercase tracking-[0.2em] text-gray-500">Scroll</span>
            <ArrowDown className="w-4 h-4 text-gray-500 animate-bounce" />
          </div>
        </div>
      </section>

      {/* 2. BRAND STORY SECTION */}
      <section className="py-32 px-6 bg-[#0F0F0F] relative">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
          <div className="space-y-8">
            <div className="w-16 h-0.5 bg-[#1B4DFF]" />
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
              <div>
                <h4 className="font-mono text-2xl font-bold text-white">500+</h4>
                <p className="text-xs uppercase tracking-wider text-gray-500 mt-1">Wash Cycles</p>
              </div>
              <div>
                <h4 className="font-mono text-2xl font-bold text-white">0.3μm</h4>
                <p className="text-xs uppercase tracking-wider text-gray-500 mt-1">Particle Capture</p>
              </div>
            </div>
          </div>
          <div className="relative aspect-[4/5] bg-gray-900 overflow-hidden border border-gray-800 group">
             {/* Placeholder for brand story image */}
             <div className="absolute inset-0 bg-gradient-to-br from-gray-800 to-black opacity-50" />
             <div className="absolute inset-0 flex items-center justify-center">
                <Sparkles className="w-24 h-24 text-gray-700 opacity-20 group-hover:opacity-40 transition-opacity duration-500" />
             </div>
          </div>
        </div>
      </section>

      {/* 3. FEATURES/PILLARS SECTION */}
      <section className="py-32 px-6 bg-[#141414]">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
            
            {/* Pillar 1 */}
            <div className="group space-y-6">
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
            </div>

            {/* Pillar 2 */}
            <div className="group space-y-6">
              <div className="aspect-video bg-black border border-gray-800 overflow-hidden relative flex items-center justify-center">
                <Cpu className="w-16 h-16 text-gray-700 group-hover:text-white transition-colors duration-500" />
                {/* Fallback visual for voice/AI */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#1B4DFF]/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              </div>
              <h3 className="font-heading text-2xl font-bold">AI Usage Assistant</h3>
              <p className="text-sm text-gray-400 leading-relaxed">
                Instant, hands-free interaction. The FiberTowel app tracks usage patterns and suggests optimal wash intervals.
              </p>
            </div>

            {/* Pillar 3 */}
            <div className="group space-y-6">
              <div className="aspect-video bg-black border border-gray-800 overflow-hidden relative flex items-center justify-center">
                <Battery className="w-16 h-16 text-gray-700 group-hover:text-[#1B4DFF] transition-colors duration-500" />
              </div>
              <h3 className="font-heading text-2xl font-bold">All-Day Performance</h3>
              <p className="text-sm text-gray-400 leading-relaxed">
                Optimized longevity. Lightweight construction with reinforced nano-edges guarantees performance through double shifts.
              </p>
            </div>

          </div>
        </div>
      </section>

      {/* 4. PRODUCT SHOWCASE SECTION */}
      <section className="py-32 px-6 bg-[#0F0F0F]">
        <div className="max-w-7xl mx-auto">
          <div className="flex justify-between items-end mb-16">
            <h2 className="font-heading text-4xl font-bold">The Collection</h2>
            <Link to="/products" className="text-sm uppercase tracking-widest text-gray-500 hover:text-white transition-colors">
              View All Specs
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {PRODUCTS.map((product) => (
              <Link to={`/products`} key={product.id} className="group block">
                <div className="relative aspect-[3/4] bg-[#141414] mb-6 overflow-hidden border border-gray-800 group-hover:border-gray-600 transition-colors duration-300">
                   <img 
                    src={product.image}
                    alt={product.name}
                    className="w-full h-full object-cover opacity-80 group-hover:scale-105 group-hover:opacity-100 transition-all duration-700"
                    onError={(e) => {
                      e.target.style.display = 'none'; // Hide if missing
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
            ))}
          </div>
        </div>
      </section>

      {/* 6. CALL TO ACTION SECTION */}
      <section className="py-32 px-6 bg-[#141414] border-t border-gray-900">
        <div className="max-w-xl mx-auto text-center">
          <h2 className="font-heading text-4xl md:text-5xl font-bold mb-6">Stay Ahead</h2>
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
