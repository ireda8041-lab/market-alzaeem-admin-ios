import Script from "next/script";

const BASE = process.env.NEXT_PUBLIC_APP_URL || "https://marketalzaeem.com";

export function OrganizationSchema() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "سوق الزعيم",
    description: "سوقك الموثوق للمنتجات الطازجة واللوازم بالجملة",
    url: BASE,
    logo: `${BASE}/logo.svg`,
    contactPoint: {
      "@type": "ContactPoint",
      telephone: "+20123456789",
      contactType: "خدمة العملاء",
      availableLanguage: ["العربية"],
      areaServed: "EG",
    },
    sameAs: [
      "https://facebook.com/marketalzaeem",
      "https://instagram.com/marketalzaeem",
      "https://twitter.com/marketalzaeem",
    ],
  };
  return <Script id="organization-schema" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />;
}

export function WebSiteSchema() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "سوق الزعيم",
    url: BASE,
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${BASE}/products?search={search_term_string}` },
      "query-input": "required name=search_term_string",
    },
  };
  return <Script id="website-schema" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />;
}

export function LocalBusinessSchema() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "GroceryStore",
    name: "سوق الزعيم",
    image: `${BASE}/logo.png`,
    url: BASE,
    telephone: "+20123456789",
    address: {
      "@type": "PostalAddress",
      streetAddress: "شارع التحكم",
      addressLocality: "القاهرة",
      addressCountry: "EG",
    },
    openingHoursSpecification: {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "السبت"],
      opens: "08:00",
      closes: "23:00",
    },
    priceRange: "$$",
  };
  return <Script id="localbusiness-schema" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />;
}

export function FAQSchema({ faqs }: { faqs: { q: string; a: string }[] }) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
  return <Script id="faq-schema" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />;
}

export function ProductSchema({ product }: { product: { name: string; description?: string; imageUrl?: string; price: number; sku?: string } }) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description || product.name,
    image: product.imageUrl,
    sku: product.sku,
    offers: {
      "@type": "Offer",
      price: product.price,
      priceCurrency: "EGP",
      availability: "https://schema.org/InStock",
    },
  };
  return <Script id="product-schema" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />;
}

export function BreadcrumbSchema({ items }: { items: { name: string; url: string }[] }) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
  return <Script id="breadcrumb-schema" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />;
}
