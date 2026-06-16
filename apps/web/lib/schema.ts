const baseUrl = () => process.env.NEXT_PUBLIC_APP_URL || "https://marketalzaeem.com";

export function organizationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "GroceryStore",
    "@id": `${baseUrl()}/#organization`,
    name: "سوق الزعيم",
    alternateName: "Market Al Zaeem",
    url: baseUrl(),
    logo: `${baseUrl()}/logo.svg`,
    image: `${baseUrl()}/og-image.svg`,
    description: "متجر إلكتروني متكامل للمنتجات الطازجة ومواد البقالة والجملة في دمياط الجديدة.",
    address: { "@type": "PostalAddress", addressLocality: "دمياط الجديدة", addressCountry: "EG" },
    telephone: process.env.NEXT_PUBLIC_CONTACT_PHONE || "",
    priceRange: "$$",
    currenciesAccepted: "EGP",
    sameAs: [
      process.env.NEXT_PUBLIC_FACEBOOK_URL || "",
      process.env.NEXT_PUBLIC_INSTAGRAM_URL || "",
    ].filter(Boolean),
  };
}

export function websiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${baseUrl()}/#website`,
    url: baseUrl(),
    name: "سوق الزعيم",
    description: "متجرك الإلكتروني الموثوق",
    publisher: { "@id": `${baseUrl()}/#organization` },
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${baseUrl()}/products?search={search_term_string}` },
      "query-input": "required name=search_term_string",
    },
  };
}

export function breadcrumbSchema(items: { name: string; url: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "@id": `${baseUrl()}/#breadcrumb`,
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

interface ReviewInput {
  id: number;
  rating: number;
  comment?: string | null;
  author: string;
  datePublished: string;
}

interface ProductSchemaInput {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  shortDescription?: string | null;
  imageUrl?: string | null;
  price: number;
  discountedPrice?: number | null;
  wholesalePrice?: number | null;
  stock: number;
  sku?: string | null;
  unit?: string | null;
  category: { name: string };
  averageRating?: number;
  totalReviews?: number;
  reviews?: ReviewInput[];
}

export function productSchema(product: ProductSchemaInput) {
  const offers: Record<string, unknown>[] = [
    {
      "@type": "Offer",
      price: product.discountedPrice ?? product.price,
      priceCurrency: "EGP",
      availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      url: `${baseUrl()}/products/${product.slug}`,
      sku: product.sku || undefined,
    },
  ];

  if (product.wholesalePrice && product.wholesalePrice < product.price) {
    offers.push({
      "@type": "Offer",
      price: product.wholesalePrice,
      priceCurrency: "EGP",
      availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      url: `${baseUrl()}/products/${product.slug}`,
      sku: product.sku || undefined,
      name: "سعر الجملة",
    });
  }

  const result: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${baseUrl()}/products/${product.slug}#product`,
    name: product.name,
    description: product.shortDescription || product.description || "",
    image: product.imageUrl || `${baseUrl()}/og-image.svg`,
    sku: product.sku || undefined,
    category: product.category.name,
    offers: offers.length === 1 ? offers[0] : offers,
    brand: { "@type": "Brand", name: "سوق الزعيم" },
  };

  if (product.totalReviews && product.totalReviews > 0 && product.averageRating) {
    result.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: product.averageRating,
      reviewCount: product.totalReviews,
      bestRating: 5,
      worstRating: 1,
    };
  }

  if (product.reviews && product.reviews.length > 0) {
    result.review = product.reviews.map((r) => ({
      "@type": "Review",
      "@id": `${baseUrl()}/products/${product.slug}#review-${r.id}`,
      reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5 },
      author: { "@type": "Person", name: r.author },
      datePublished: r.datePublished,
      ...(r.comment ? { description: r.comment } : {}),
    }));
  }

  return result;
}

export function faqSchema(questions: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": `${baseUrl()}/#faq`,
    mainEntity: questions.map((q) => ({
      "@type": "Question",
      name: q.question,
      acceptedAnswer: { "@type": "Answer", text: q.answer },
    })),
  };
}

export function webpageSchema(title: string, description: string, path: string) {
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${baseUrl()}${path}#webpage`,
    url: `${baseUrl()}${path}`,
    name: title,
    description,
    isPartOf: { "@id": `${baseUrl()}/#website` },
    about: { "@id": `${baseUrl()}/#organization` },
    breadcrumb: { "@id": `${baseUrl()}/#breadcrumb` },
  };
}
