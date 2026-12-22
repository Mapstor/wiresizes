import { generateBreadcrumbSchema } from '@/utils/breadcrumbs';
import { ORGANIZATION, ORGANIZATION_REF, PERSON, PERSON_REF } from '@/lib/identity';
import { imageSchema } from '@/lib/page-picture';

interface ArticleData {
  headline: string;
  description: string;
  url: string;
  /** YYYY-MM-DD, from src/data/page-dates.json (articleDates() in src/lib/page-dates.ts). */
  datePublished: string;
  /** YYYY-MM-DD, from src/data/page-dates.json (articleDates() in src/lib/page-dates.ts). */
  dateModified: string;
}

interface ArticleSchemaProps {
  article: ArticleData;
}

// The image of a page without a drawing of its own (WSZ-054): the sharing card of the whole site.
const SITE_CARD = {
  '@type': 'ImageObject',
  url: 'https://wiresizes.com/opengraph-image',
  width: 1200,
  height: 630,
};

export function ArticleSchema({ article }: ArticleSchemaProps) {
  const { image, page, charts } = imageSchema(article.url);
  const articleSchema = {
    '@type': 'Article',
    '@id': `${article.url}#article`,
    headline: article.headline,
    description: article.description,
    image: image ?? SITE_CARD,
    author: PERSON_REF,
    publisher: ORGANIZATION_REF,
    datePublished: article.datePublished,
    dateModified: article.dateModified,
    mainEntityOfPage: page
  };

  const breadcrumbSchema = generateBreadcrumbSchema(article.url);

  const combinedSchema = {
    '@context': 'https://schema.org',
    '@graph': [articleSchema, ...charts, breadcrumbSchema, PERSON, ORGANIZATION]
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(combinedSchema) }}
    />
  );
}