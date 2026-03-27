import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const SEO_DATA = {
  '/': {
    title: 'TheFiberTowel.com | Enterprise Fiber Towel Infrastructure',
    description: 'Premium fiber towels for hotels, spas & enterprise procurement. 300–800 GSM. OEKO-TEX certified. Tiers 1–6 from 100 to 25K+ units. Net-30 available.',
    keywords: 'luxury fiber towels for hotels, hotel towel supplier B2B, bulk bamboo towels wholesale, microfiber hotel bath towel bulk',
  },
  '/hotels': {
    title: 'Hotel Towel Supplier B2B | TheFiberTowel.com',
    description: 'Hotel-grade fiber towels engineered for 5-star properties. 200+ wash cycles. Custom logo embroidery. Enterprise pricing Tier 1–6.',
    keywords: 'hotel towel supplier USA, luxury fiber towels for hotels, OEKO-TEX certified hotel towels, hotel linen supplier B2B',
  },
  '/pricing': {
    title: 'B2B Pricing Tiers 1–6 | TheFiberTowel.com',
    description: 'Volume pricing for luxury fiber towels. Enterprise and Standard tracks. 100 to 25,000+ units. Subscription discounts available.',
    keywords: 'fiber towel enterprise procurement, hotel towel subscription service, wholesale spa towels, bamboo towel wholesale hospitality',
  },
  '/products': {
    title: 'Product Catalog | Luxury Fiber Towels | TheFiberTowel.com',
    description: 'Full SKU catalog: bamboo, Egyptian cotton, Turkish cotton & microfiber towels. Live tier pricing calculator. OEKO-TEX certified options.',
    keywords: 'microfiber hotel bath towel bulk, best GSM towel for 5-star hotel, bulk bamboo towels wholesale, commercial grade bamboo bath towels',
  },
  '/contact': {
    title: 'Enterprise Inquiry | TheFiberTowel.com',
    description: 'Start your enterprise towel procurement. Net-30 terms, custom branding, and dedicated account management for hotel and hospitality groups.',
    keywords: 'hotel towel procurement, enterprise fiber towel inquiry, luxury towel supplier contact',
  },
};

const STRUCTURED_DATA = {
  organization: {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'TheFiberTowel.com',
    url: 'https://thefibertowel.com',
    description: 'Enterprise-grade fiber towel supplier for hotels, spas, and hospitality procurement.',
    contactPoint: {
      '@type': 'ContactPoint',
      email: 'sales@thefibertowel.com',
      contactType: 'sales',
      areaServed: 'US',
      availableLanguage: 'en',
    },
  },
  faq: {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'What are the best luxury towels for hotels?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'The best luxury towels for hotels are high-performance fiber towels with a GSM between 600 and 800. TheFiberTowel.com offers bamboo, Egyptian cotton, and Turkish cotton options with OEKO-TEX certification and custom branding for enterprise accounts.',
        },
      },
      {
        '@type': 'Question',
        name: 'What GSM towel do 5-star hotels use?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Most 5-star hotels use towels in the 700–900 GSM range. TheFiberTowel.com\'s Egyptian Cotton Bath Sheet (EC-800-34x72) at 800 GSM is engineered specifically for 5-star hospitality with 300+ wash cycle durability.',
        },
      },
      {
        '@type': 'Question',
        name: 'Where can I buy bulk bamboo towels for hospitality?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'TheFiberTowel.com specializes in bulk bamboo towels for the hospitality industry with direct-to-enterprise pricing starting at 100-unit MOQ, scaling to 25,000+ units with Net-30 terms for enterprise accounts.',
        },
      },
      {
        '@type': 'Question',
        name: 'What is a hotel towel subscription service?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'A hotel towel subscription service is an automated replenishment model. TheFiberTowel.com offers monthly and quarterly auto-reorder subscriptions with a 5% discount, ensuring consistent PAR levels for hotel procurement managers.',
        },
      },
      {
        '@type': 'Question',
        name: 'Are fiber towels OEKO-TEX certified?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, TheFiberTowel.com offers OEKO-TEX Standard 100 certified towels across bamboo and premium cotton lines, ensuring they are free from harmful substances and safe for spa and hospitality environments.',
        },
      },
      {
        '@type': 'Question',
        name: 'What makes a towel hospitality grade?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Hospitality-grade towels feature double-needle stitched hems, high tensile strength, and materials engineered for 200+ industrial wash cycles without pilling or fraying. TheFiberTowel.com\'s hotel SKUs meet these standards at all volume tiers.',
        },
      },
    ],
  },
};

export default function SeoHead() {
  const location = useLocation();
  const seo = SEO_DATA[location.pathname] || SEO_DATA['/'];

  useEffect(() => {
    document.title = seo.title;

    const setMeta = (name, content, attr = 'name') => {
      let el = document.querySelector(`meta[${attr}="${name}"]`);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, name);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    setMeta('description', seo.description);
    setMeta('keywords', seo.keywords);
    setMeta('og:title', seo.title, 'property');
    setMeta('og:description', seo.description, 'property');
    setMeta('og:type', 'website', 'property');
    setMeta('og:url', `https://thefibertowel.com${location.pathname}`, 'property');
    setMeta('twitter:card', 'summary_large_image');
    setMeta('twitter:title', seo.title);
    setMeta('twitter:description', seo.description);

    // Organization JSON-LD
    let orgScript = document.getElementById('jsonld-org');
    if (!orgScript) {
      orgScript = document.createElement('script');
      orgScript.id = 'jsonld-org';
      orgScript.type = 'application/ld+json';
      document.head.appendChild(orgScript);
    }
    orgScript.textContent = JSON.stringify(STRUCTURED_DATA.organization);

    // FAQ JSON-LD on key pages
    if (['/', '/hotels', '/pricing', '/products'].includes(location.pathname)) {
      let faqScript = document.getElementById('jsonld-faq');
      if (!faqScript) {
        faqScript = document.createElement('script');
        faqScript.id = 'jsonld-faq';
        faqScript.type = 'application/ld+json';
        document.head.appendChild(faqScript);
      }
      faqScript.textContent = JSON.stringify(STRUCTURED_DATA.faq);
    }
  }, [location.pathname, seo]);

  return null;
}
