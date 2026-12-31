import type { PlanRecord } from './validation';

export interface BrandData {
  siteId: string;
  brandId: string;
  nameZh: string;
  nameEn: string;
  domain: string;
  canonicalUrl: string;
  slogan: string;
  designVersion: string;
  recordedSinceYear: number;
  telegramHandle: string;
  telegramUrl: string;
  verificationStatus: string;
  verificationSource: string;
  sourceVersion: string;
  confirmedOn: string;
  seo: {
    title: string;
    description: string;
    ogImage: string;
    locale: string;
  };
  dataBoundaryNote: string;
  sourceNote: string;
}

export interface FAQItem {
  id: string;
  featured: boolean;
  question: string;
  answer: string;
}

/**
 * Generates truthful, strictly grounded JSON-LD @graph without fake ratings,
 * reviews, sales counts, or unverified inventory availability.
 */
export function buildJsonLd(
  brand: BrandData,
  plans: PlanRecord[],
  faqs: FAQItem[],
  includeFaqSchema = true
): Record<string, unknown> {
  const siteUrl = brand.canonicalUrl;
  const orgId = `${siteUrl}#organization`;
  const websiteId = `${siteUrl}#website`;
  const webpageId = `${siteUrl}#webpage`;
  const itemListId = `${siteUrl}#plan-list`;

  const graph: Record<string, unknown>[] = [
    {
      '@type': 'Organization',
      '@id': orgId,
      name: brand.nameZh,
      alternateName: brand.nameEn,
      url: siteUrl,
      sameAs: [brand.telegramUrl],
      contactPoint: {
        '@type': 'ContactPoint',
        contactType: 'customer support',
        url: brand.telegramUrl,
        availableLanguage: ['zh-CN'],
      },
    },
    {
      '@type': 'WebSite',
      '@id': websiteId,
      url: siteUrl,
      name: `${brand.nameZh}官网`,
      alternateName: brand.nameEn,
      inLanguage: 'zh-CN',
      publisher: { '@id': orgId },
    },
    {
      '@type': 'WebPage',
      '@id': webpageId,
      url: siteUrl,
      name: brand.seo.title,
      description: brand.seo.description,
      inLanguage: 'zh-CN',
      dateModified: brand.confirmedOn,
      isPartOf: { '@id': websiteId },
      about: { '@id': orgId },
      mainEntity: { '@id': itemListId },
    },
    {
      '@type': 'WebApplication',
      '@id': `${siteUrl}#calculator`,
      name: `${brand.nameZh}智能流量计算器`,
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'All',
      browserRequirements: 'Requires JavaScript for live sliders; static formula provided without JS',
      url: `${siteUrl}#calculator`,
      isPartOf: { '@id': webpageId },
      description: '在本地浏览器按每日用量、使用天数和可选流量倍率估算每月计费流量，并初筛对应光速云标准月付套餐。',
    },
    {
      '@type': 'ItemList',
      '@id': itemListId,
      name: '光速云套餐一览',
      numberOfItems: plans.length,
      itemListElement: plans.map((plan, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        item: {
          '@type': 'Product',
          '@id': `${siteUrl}#plan-${plan.planId.toLowerCase()}`,
          name: `${brand.nameZh} ${plan.displayName}`,
          alternateName: plan.name !== plan.displayName ? plan.name : undefined,
          sku: plan.planId,
          brand: { '@id': orgId },
          description: plan.usageNote ?? `${plan.displayName}，${plan.trafficDisplay}`,
          offers: {
            '@type': 'Offer',
            price: plan.price,
            priceCurrency: plan.currency,
            url: `${siteUrl}#plans`,
            description: plan.custom
              ? `展示价 ${plan.priceDisplay}，实际报价需联系站长确认`
              : `${plan.priceDisplay}，${plan.trafficDisplay}`,
          },
        },
      })),
    },
  ];

  if (includeFaqSchema && faqs.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${siteUrl}#faq`,
      isPartOf: { '@id': webpageId },
      mainEntity: faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}
