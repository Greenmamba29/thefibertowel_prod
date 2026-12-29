import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-ink text-white/80">
      <div className="wrap flex flex-col gap-4 py-10 text-sm sm:flex-row sm:items-center sm:justify-between">
        <p>© {new Date().getFullYear()} The Fiber Towel</p>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6">
          {[['/#towels', 'Towels'], ['/#count', 'How many'], ['/washing', 'Washing'], ['/#quote', 'Get a price']].map(([to, l]) => <Link key={to} to={to} className="flex min-h-11 items-center hover:text-white hover:underline">{l}</Link>)}
        </nav>
      </div>
    </footer>
  );
}
