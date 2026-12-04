import site from '../data/site.json';
import type { Service } from '../data/services';

type Schema = Record<string, unknown>;

// Deployment base path (GitHub Pages serves the site from a subfolder).
const base = import.meta.env.BASE_URL;

function siteRoot(baseUrl: URL | string): string {
  return new URL(base, String(baseUrl)).href.replace(/\/+$/, '');
}

/** Parse the first number from a price label such as "1 500 ₽/мес". */
function priceValue(priceFrom: string): number | undefined {
  const match = priceFrom.replace(/\s/g, '').match(/(\d+)/);
  return match ? Number(match[1]) : undefined;
}

export function professionalServiceSchema(baseUrl: URL | string): Schema {
  const root = siteRoot(baseUrl);

  return {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    '@id': `${root}#organization`,
    name: site.brand,
    legalName: site.legalName,
    alternateName: site.legalName,
    description: site.description,
    slogan: site.slogan,
    url: `${root}/`,
    logo: new URL(`${base}apple-touch-icon.png`, String(baseUrl)).href,
    image: new URL(`${base}og.png`, String(baseUrl)).href,
    telephone: site.phoneHref,
    email: site.email,
    priceRange: '₽₽',
    currenciesAccepted: 'RUB',
    paymentAccepted: 'Наличные, банковская карта, безналичный расчёт',
    founder: {
      '@type': 'Person',
      name: site.founder,
    },
    taxID: site.inn,
    identifier: [
      { '@type': 'PropertyValue', name: 'ИНН', value: site.inn },
      { '@type': 'PropertyValue', name: 'ОГРНИП', value: site.ogrnip },
    ],
    address: {
      '@type': 'PostalAddress',
      addressCountry: 'RU',
      addressRegion: site.address,
    },
    areaServed: [
      {
        '@type': 'Country',
        name: site.region,
      },
    ],
    knowsAbout: [
      'ИТ-поддержка',
      'ремонт компьютеров и торгового оборудования',
      'создание сайтов',
      'SEO',
      'SMM',
      'Яндекс Директ',
      'продвижение на Авито',
      'фирменный стиль',
      'мерч',
    ],
    contactPoint: [
      {
        '@type': 'ContactPoint',
        telephone: site.phoneHref,
        email: site.email,
        contactType: 'customer service',
        availableLanguage: ['ru'],
        areaServed: 'RU',
      },
    ],
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
        opens: '08:00',
        closes: '23:00',
      },
    ],
    sameAs: site.sameAs,
  };
}

export function websiteSchema(baseUrl: URL | string): Schema {
  const root = siteRoot(baseUrl);

  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${root}#website`,
    url: `${root}/`,
    name: site.brand,
    alternateName: site.legalName,
    description: site.description,
    inLanguage: 'ru-RU',
    publisher: {
      '@id': `${root}#organization`,
    },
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
  const root = siteRoot(baseUrl);

  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Услуги IVA',
    itemListElement: services.map((service, index) => {
      const url = new URL(`${base}services/${service.slug}/`, String(baseUrl)).href;
      const price = priceValue(service.priceFrom);

      return {
        '@type': 'ListItem',
        position: index + 1,
        item: {
          '@type': 'Service',
          name: service.title,
          description: service.description,
          serviceType: service.title,
          url,
          areaServed: {
            '@type': 'Country',
            name: site.region,
          },
          provider: {
            '@type': 'ProfessionalService',
            '@id': `${root}#organization`,
            name: site.brand,
            url: `${root}/`,
            telephone: site.phoneHref,
            email: site.email,
          },
          ...(price
            ? {
                offers: {
                  '@type': 'Offer',
                  priceCurrency: 'RUB',
                  price,
                  description: `от ${service.priceFrom}`,
                  availability: 'https://schema.org/InStock',
                  url,
                },
              }
            : {}),
        },
      };
    }),
  };
}

export function servicePageSchema(options: {
  baseUrl: URL | string;
  service: Service;
  content: { h1: string; seoDescription: string; keywords: string[] };
}): Schema {
  const root = siteRoot(options.baseUrl);
  const url = new URL(`${base}services/${options.service.slug}/`, String(options.baseUrl)).href;
  const price = priceValue(options.service.priceFrom);

  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    '@id': `${url}#service`,
    name: options.service.title,
    serviceType: options.service.title,
    description: options.content.seoDescription,
    url,
    category: options.service.direction,
    keywords: options.content.keywords.join(', '),
    areaServed: {
      '@type': 'Country',
      name: site.region,
    },
    provider: {
      '@type': 'ProfessionalService',
      '@id': `${root}#organization`,
      name: site.brand,
      url: `${root}/`,
      telephone: site.phoneHref,
      email: site.email,
    },
    ...(price
      ? {
          offers: {
            '@type': 'Offer',
            priceCurrency: 'RUB',
            price,
            description: `от ${options.service.priceFrom}`,
            availability: 'https://schema.org/InStock',
            url,
          },
        }
      : {}),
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
  const root = siteRoot(options.baseUrl);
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
    keywords: [options.tag, 'малый бизнес', 'IVA'].join(', '),
    image,
    url,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': url,
    },
    isPartOf: {
      '@id': `${root}#website`,
    },
    author: {
      '@type': 'Person',
      name: site.founder,
      url: `${root}/about/`,
    },
    publisher: {
      '@type': 'Organization',
      '@id': `${root}#organization`,
      name: site.brand,
      url: `${root}/`,
      logo: {
        '@type': 'ImageObject',
        url: new URL(`${base}apple-touch-icon.png`, String(options.baseUrl)).href,
        width: 180,
        height: 180,
      },
    },
  };
}

export function newsListSchema(
  baseUrl: URL | string,
  posts: Array<{ title: string; description: string; date: Date; slug: string }>,
): Schema {
  const root = siteRoot(baseUrl);

  return {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    '@id': `${root}/news/#blog`,
    name: `Блог ${site.brand}`,
    description: 'Практические заметки об ИТ, маркетинге и дизайне для малого бизнеса.',
    url: `${root}/news/`,
    inLanguage: 'ru-RU',
    publisher: {
      '@id': `${root}#organization`,
    },
    blogPost: posts.map((post) => ({
      '@type': 'BlogPosting',
      headline: post.title,
      description: post.description,
      url: `${root}/news/${post.slug}/`,
      datePublished: post.date.toISOString(),
      author: {
        '@type': 'Person',
        name: site.founder,
      },
    })),
  };
}
