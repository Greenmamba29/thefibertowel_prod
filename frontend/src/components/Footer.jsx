import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-[#09090B] border-t border-border/40 pt-16 pb-8" data-testid="footer">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-16">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 bg-primary flex items-center justify-center">
                <span className="font-heading font-bold text-sm text-white">FT</span>
              </div>
              <span className="font-heading text-lg font-bold tracking-tight">
                THE<span className="text-primary">FIBER</span>TOWEL
              </span>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              The default reorder platform for commercial microfiber supply. Predictable pricing. Enterprise contracts.
            </p>
          </div>

          {/* Industries */}
          <div>
            <h4 className="font-heading text-sm font-bold uppercase tracking-wider mb-4 text-foreground">Industries</h4>
            <div className="space-y-2.5">
              <Link to="/hotels" className="block text-sm text-muted-foreground hover:text-primary transition-colors">Hotels & Hospitality</Link>
              <Link to="/auto-detailing" className="block text-sm text-muted-foreground hover:text-primary transition-colors">Auto Detailing</Link>
              <Link to="/universities" className="block text-sm text-muted-foreground hover:text-primary transition-colors">Universities & Facilities</Link>
            </div>
          </div>

          {/* Platform */}
          <div>
            <h4 className="font-heading text-sm font-bold uppercase tracking-wider mb-4 text-foreground">Platform</h4>
            <div className="space-y-2.5">
              <Link to="/products" className="block text-sm text-muted-foreground hover:text-primary transition-colors">Product Catalog</Link>
              <Link to="/pricing" className="block text-sm text-muted-foreground hover:text-primary transition-colors">Tier Pricing</Link>
              <Link to="/contact" className="block text-sm text-muted-foreground hover:text-primary transition-colors">Enterprise Contracts</Link>
              <Link to="/auth" className="block text-sm text-muted-foreground hover:text-primary transition-colors">B2B Account</Link>
            </div>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-heading text-sm font-bold uppercase tracking-wider mb-4 text-foreground">Contact</h4>
            <div className="space-y-2.5 text-sm text-muted-foreground">
              <p>Enterprise: sales@thefibertowel.com</p>
              <p>Support: support@thefibertowel.com</p>
              <p className="font-mono text-xs text-primary">MON-FRI 8AM-6PM EST</p>
            </div>
          </div>
        </div>

        <div className="border-t border-border/40 pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-xs text-muted-foreground">&copy; {new Date().getFullYear()} TheFiberTowel. Supply Infrastructure Platform.</p>
          <div className="flex items-center gap-6 text-xs text-muted-foreground">
            <span>Privacy</span>
            <span>Terms</span>
            <span>Sitemap</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
