import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const PAGES = {
  '/': ['Microfiber detailing towels in bulk | The Fiber Towel', 'Five color-coded microfiber towels for car detailers: paint, drying, glass, interior and wheels. Work out how many your shop needs and ask for a price.'],
  '/washing': ['How to wash microfiber towels | The Fiber Towel', 'Six steps that stop lint, streaks and bleeding color in microfiber detailing towels.'],
  '/products': ['Shop | The Fiber Towel', 'Towels with prices by quantity.'],
};

export default function SeoHead() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    const [title, description] = PAGES[pathname] || ['The Fiber Towel', PAGES['/'][1]];
    document.title = title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', description);
  }, [pathname]);
  useEffect(() => {
    const target = hash && document.getElementById(hash.slice(1));
    if (target) target.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}
