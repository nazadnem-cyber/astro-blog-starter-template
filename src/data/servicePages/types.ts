export interface ServicePageFaqItem {
  question: string;
  answer: string;
}

export interface ServicePageCard {
  title: string;
  text: string;
  icon: string;
}

export interface ServicePageStep {
  title: string;
  text: string;
}

export interface ServicePageContent {
  /** H1 of the landing page. */
  h1: string;
  /** Title tag. */
  seoTitle: string;
  /** Meta description. */
  seoDescription: string;
  /** Lead paragraph under H1. */
  lead: string;
  /** Two short paragraphs for the "Если коротко" section. */
  intro: string[];
  /** Context for the price in the hero card. */
  priceNote: string;
  /** "Кому подходит" cards. */
  audience: ServicePageCard[];
  /** "С чем обращаются" list. */
  symptoms: string[];
  /** "Что вы получите" cards. */
  deliverables: ServicePageCard[];
  /** "Как проходит работа" steps. */
  process: ServicePageStep[];
  /** "Что меняется" cards. */
  outcomes: ServicePageCard[];
  /** Page-specific FAQ. */
  faq: ServicePageFaqItem[];
  /** Slugs of related services. */
  related: string[];
  /** Keywords for the Service schema. */
  keywords: string[];
}
