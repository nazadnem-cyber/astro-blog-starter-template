import site from '../data/site.json';
import type { Service } from '../data/services';

type Schema = Record<string, unknown>;

// Deployment base path (GitHub Pages serves the site from a subfolder).
const base = import.meta.env.BASE_URL;

export function professionalServiceSchema(baseUrl: URL | string): Schema {
  const url = String(baseUrl);

  return {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    name: site.brand,
    alternateName: site.legalName,
    description: site.description,
    url,
    image: new URL(`${base}og.png`, url).href,
    telephone: site.phoneHref,
    email: site.email,
    priceRange: '₽₽',
    areaServed: [
      {
        '@type': 'Country',
        name: site.region,
      },
    ],
    address: {
      '@type': 'PostalAddress',
      addressCountry: 'RU',
      addressRegion: site.address,
    },
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
        opens: '00:00',
        closes: '23:59',
      },
    ],
    sameAs: site.sameAs,
  };
}

export function faqSchema(items: Array<{ question: string; answer: string }>): Schema {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

export function breadcrumbSchema(
  baseUrl: URL | string,
  items: Array<{ label: string; href: string }>,
): Schema {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.label,
      item: new URL(`${base}${item.href.replace(/^\//, '')}`, baseUrl).href,
    })),
  };
}

export function servicesSchema(baseUrl: URL | string, services: Service[]): Schema {
  const url = String(baseUrl);

  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Услуги IVA',
    itemListElement: services.map((service, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': 'Service',
        name: service.title,
        description: service.description,
        serviceType: service.title,
        url: new URL(`${base}services/#${service.slug}`, url).href,
        areaServed: {
          '@type': 'Country',
          name: site.region,
        },
        provider: {
          '@type': 'ProfessionalService',
          name: site.brand,
          url,
          telephone: site.phoneHref,
          email: site.email,
        },
      },
    })),
  };
}

export function articleSchema(options: {
  baseUrl: URL | string;
  title: string;
  description: string;
  date: Date;
  tag: string;
  slug: string;
}): Schema {
  const url = new URL(`${base}news/${options.slug}/`, String(options.baseUrl)).href;
  const image = new URL(`${base}og.png`, String(options.baseUrl)).href;

  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: options.title,
    description: options.description,
    datePublished: options.date.toISOString(),
    dateModified: options.date.toISOString(),
    inLanguage: 'ru-RU',
    articleSection: options.tag,
    image,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': url,
    },
    author: {
      '@type': 'Organization',
      name: site.brand,
      url: String(options.baseUrl),
    },
    publisher: {
      '@type': 'Organization',
      name: site.brand,
      logo: {
        '@type': 'ImageObject',
        url: new URL(`${base}favicon.svg`, String(options.baseUrl)).href,
      },
    },
  };
}
