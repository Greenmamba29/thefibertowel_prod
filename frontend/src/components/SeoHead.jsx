import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const PAGES = {
  '/': ['The Fiber Towel | Build a bulk towel order', 'Choose the size, weight, color and stripe of your towels, see them in 3D, and ask for a bulk price.'],
  '/hotels': ['Hotel towels in bulk | The Fiber Towel', 'Set the size and weight of your hotel’s bath, hand and face towels, and ask for a bulk price.'],
  '/universities': ['Gym towels in bulk | The Fiber Towel', 'Striped gym and campus towels in the size and weight you choose. Ask for a bulk price.'],
  '/auto-detailing': ['Detailing cloths in bulk | The Fiber Towel', 'Microfiber cloths for car detailing in the size and weight you choose. Ask for a bulk price.'],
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
