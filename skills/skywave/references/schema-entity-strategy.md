# Schema & Entity Strategy — Complete Reference

## 1. CORE SCHEMA TYPES

### Organization
```json
{
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": "Company Name",
  "url": "https://example.com",
  "logo": "https://example.com/logo.png",
  "description": "Company description",
  "foundingDate": "2020-01-01",
  "founder": { "@type": "Person", "name": "Founder Name" },
  "sameAs": [
    "https://facebook.com/company",
    "https://twitter.com/company",
    "https://linkedin.com/company"
  ],
  "address": {
    "@type": "PostalAddress",
    "streetAddress": "123 Main St",
    "addressLocality": "City",
    "addressRegion": "Region",
    "postalCode": "12345",
    "addressCountry": "US"
  },
  "contactPoint": {
    "@type": "ContactPoint",
    "telephone": "+1-123-456-7890",
    "contactType": "customer service",
    "availableLanguage": ["English", "Arabic"]
  }
}
```

### Local Business
```json
{
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  "name": "Business Name",
  "url": "https://example.com",
  "telephone": "+1-123-456-7890",
  "priceRange": "$$",
  "openingHoursSpecification": [
    { "@type": "OpeningHoursSpecification", "dayOfWeek": "Monday", "opens": "09:00", "closes": "17:00" }
  ],
  "address": { "@type": "PostalAddress", ... },
  "geo": { "@type": "GeoCoordinates", "latitude": "40.7128", "longitude": "-74.0060" },
  "image": "https://example.com/photo.jpg",
  "aggregateRating": { "@type": "AggregateRating", "ratingValue": "4.5", "reviewCount": "100" }
}
```

### Article / BlogPosting
```json
{
  "@context": "https://schema.org",
  "@type": "Article",
  "headline": "Article Title",
  "description": "Brief description",
  "author": { "@type": "Person", "name": "Author Name", "url": "https://example.com/author" },
  "datePublished": "2026-01-01T10:00:00Z",
  "dateModified": "2026-05-01T10:00:00Z",
  "image": "https://example.com/image.jpg",
  "publisher": { "@type": "Organization", "name": "Publisher", "logo": "..." },
  "mainEntityOfPage": { "@type": "WebPage", "@id": "https://example.com/article" }
}
```

### FAQPage
```json
{
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [
    {
      "@type": "Question",
      "name": "Question 1?",
      "acceptedAnswer": { "@type": "Answer", "text": "Answer 1" }
    },
    {
      "@type": "Question",
      "name": "Question 2?",
      "acceptedAnswer": { "@type": "Answer", "text": "Answer 2" }
    }
  ]
}
```

### Product
```json
{
  "@context": "https://schema.org",
  "@type": "Product",
  "name": "Product Name",
  "description": "Product description",
  "image": "https://example.com/product.jpg",
  "sku": "SKU123",
  "mpn": "MPN123",
  "brand": { "@type": "Brand", "name": "Brand Name" },
  "offers": {
    "@type": "Offer",
    "url": "https://example.com/product",
    "priceCurrency": "USD",
    "price": "29.99",
    "priceValidUntil": "2027-12-31",
    "availability": "https://schema.org/InStock"
  },
  "aggregateRating": {
    "@type": "AggregateRating",
    "ratingValue": "4.5",
    "reviewCount": "50"
  }
}
```

### SoftwareApplication
```json
{
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "name": "App Name",
  "operatingSystem": "Web, iOS, Android",
  "applicationCategory": "BusinessApplication",
  "offers": {
    "@type": "Offer",
    "price": "0",
    "priceCurrency": "USD"
  }
}
```

### Service
```json
{
  "@context": "https://schema.org",
  "@type": "Service",
  "name": "Service Name",
  "description": "Service description",
  "provider": { "@type": "Organization", "name": "Provider Name" },
  "areaServed": { "@type": "City", "name": "City Name" }
}
```

### Event
```json
{
  "@context": "https://schema.org",
  "@type": "Event",
  "name": "Event Name",
  "startDate": "2026-06-15T09:00:00Z",
  "endDate": "2026-06-15T17:00:00Z",
  "location": {
    "@type": "Place",
    "name": "Venue Name",
    "address": { "@type": "PostalAddress", "addressLocality": "City", "addressCountry": "US" }
  },
  "offers": {
    "@type": "Offer",
    "url": "https://example.com/tickets",
    "price": "99",
    "priceCurrency": "USD",
    "availability": "https://schema.org/InStock"
  }
}
```

### BreadcrumbList
```json
{
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  "itemListElement": [
    { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://example.com" },
    { "@type": "ListItem", "position": 2, "name": "Category", "item": "https://example.com/category" },
    { "@type": "ListItem", "position": 3, "name": "Page", "item": "https://example.com/category/page" }
  ]
}
```

### VideoObject
```json
{
  "@context": "https://schema.org",
  "@type": "VideoObject",
  "name": "Video Title",
  "description": "Video description",
  "thumbnailUrl": "https://example.com/thumbnail.jpg",
  "uploadDate": "2026-01-01T10:00:00Z",
  "duration": "PT5M30S",
  "contentUrl": "https://example.com/video.mp4"
}
```

### JobPosting
```json
{
  "@context": "https://schema.org",
  "@type": "JobPosting",
  "title": "Job Title",
  "description": "Job description",
  "datePosted": "2026-01-01",
  "employmentType": "FULL_TIME",
  "hiringOrganization": { "@type": "Organization", "name": "Company", "sameAs": "https://example.com" },
  "jobLocation": { "@type": "Place", "address": { "@type": "PostalAddress", "addressLocality": "City" } }
}
```

### Course
```json
{
  "@context": "https://schema.org",
  "@type": "Course",
  "name": "Course Name",
  "description": "Course description",
  "provider": { "@type": "Organization", "name": "Provider", "sameAs": "https://example.com" },
  "educationalCredentialAwarded": "Certificate"
}
```

### Recipe
```json
{
  "@context": "https://schema.org",
  "@type": "Recipe",
  "name": "Recipe Name",
  "author": { "@type": "Person", "name": "Chef Name" },
  "datePublished": "2026-01-01",
  "description": "Recipe description",
  "prepTime": "PT15M",
  "cookTime": "PT30M",
  "totalTime": "PT45M",
  "recipeYield": "4 servings",
  "recipeIngredient": ["Ingredient 1", "Ingredient 2"],
  "recipeInstructions": [
    { "@type": "HowToStep", "text": "Step 1" },
    { "@type": "HowToStep", "text": "Step 2" }
  ],
  "nutrition": { "@type": "NutritionInformation", "calories": "250 calories" }
}
```

### HowTo
```json
{
  "@context": "https://schema.org",
  "@type": "HowTo",
  "name": "How to Do X",
  "description": "Step-by-step guide",
  "step": [
    { "@type": "HowToStep", "position": 1, "text": "Step 1", "image": "https://example.com/step1.jpg" },
    { "@type": "HowToStep", "position": 2, "text": "Step 2" }
  ],
  "totalTime": "PT30M",
  "tool": [{ "@type": "HowToTool", "name": "Tool name" }]
}
```

### Dataset
```json
{
  "@context": "https://schema.org",
  "@type": "Dataset",
  "name": "Dataset Name",
  "description": "Dataset description",
  "url": "https://example.com/dataset",
  "sameAs": "https://doi.org/10.1234/dataset",
  "creator": { "@type": "Organization", "name": "Creator" },
  "datePublished": "2026-01-01",
  "inLanguage": "en",
  "license": "https://creativecommons.org/licenses/by/4.0/"
}
```

### Book
```json
{
  "@context": "https://schema.org",
  "@type": "Book",
  "name": "Book Title",
  "author": { "@type": "Person", "name": "Author" },
  "isbn": "978-1234567890",
  "numberOfPages": "300",
  "publisher": "Publisher Name",
  "datePublished": "2026-01-01"
}
```

### MedicalCondition
```json
{
  "@context": "https://schema.org",
  "@type": "MedicalCondition",
  "name": "Condition Name",
  "description": "Description",
  "symptoms": { "@type": "MedicalSymptom", "name": "Symptom" },
  "possibleTreatment": { "@type": "MedicalTherapy", "name": "Treatment" }
}
```

### WebSite with SearchAction
```json
{
  "@context": "https://schema.org",
  "@type": "WebSite",
  "name": "Site Name",
  "url": "https://example.com",
  "potentialAction": {
    "@type": "SearchAction",
    "target": {
      "@type": "EntryPoint",
      "urlTemplate": "https://example.com/search?q={search_term_string}"
    },
    "query-input": "required name=search_term_string"
  }
}
```

## 2. ENTITY STRATEGY

### Entity Identification
For every project, identify:
- **Primary Entity**: Organization, Person, or LocalBusiness
- **Secondary Entities**: Products, Services, Locations, Events, Authors
- **Topic Entities**: Subject areas, keywords, concepts
- **Relationship Entities**: How entities relate to each other

### Entity Map Template
| Entity Type | Entity Name | Schema Type | Pages | Relationships |
|-------------|-------------|-------------|-------|---------------|
| Organization | Company Inc | Organization | Home, About, Contact | founder: Person, location: Place |
| Person | John Doe | Person | About, Blog | worksFor: Organization |
| Service | Web Design | Service | Services | provider: Organization |
| City | New York | City | Local landing | containedIn: State |

### Naming Consistency
Entity names must be identical across:
- Page titles
- H1 headings
- Body copy (first mention)
- Schema markup
- Meta descriptions
- Alt text
- Internal links
- External citations

---

## 3. SCHEMA BY PAGE TYPE MATRIX

| Page Type | Primary Schema | Secondary Schema | Conditional |
|-----------|---------------|-----------------|-------------|
| Home | WebSite, WebPage, Organization/LocalBusiness | BreadcrumbList | SearchAction if site search |
| About | AboutPage, Organization/Person | BreadcrumbList | sameAs links |
| Service | Service, WebPage | BreadcrumbList | FAQPage if FAQ present |
| Product | Product, WebPage | Offer, AggregateRating | Review, FAQPage |
| Pricing | WebPage | BreadcrumbList | Offer, Product |
| Blog Index | CollectionPage, Blog | BreadcrumbList | — |
| Blog Post | Article/BlogPosting, Person | BreadcrumbList | FAQPage if FAQ |
| FAQ | FAQPage, WebPage | BreadcrumbList | — |
| Contact | ContactPage, Organization | BreadcrumbList | PostalAddress, GeoCoordinates |
| Local | LocalBusiness, WebPage | BreadcrumbList | GeoCoordinates, OpeningHours |
| Event | Event, WebPage | BreadcrumbList | Offer, Place |
| Job | JobPosting, WebPage | BreadcrumbList | Place, Organization |
| Course | Course, WebPage | BreadcrumbList | EducationalCredential |
| Recipe | Recipe, WebPage | BreadcrumbList | NutritionInformation, Video |
| HowTo | HowTo, WebPage | BreadcrumbList | HowToStep, HowToTool |
| Video | VideoObject, WebPage | BreadcrumbList | — |
| Book | Book, WebPage | BreadcrumbList | Author, Review |
| Medical | MedicalCondition, WebPage | BreadcrumbList | MedicalSymptom, MedicalTherapy |
| Dataset | Dataset, DataCatalog | BreadcrumbList | — |
| Software | SoftwareApplication, WebPage | BreadcrumbList | Offer, Review |
| Profile | ProfilePage, Person | BreadcrumbList | — |
| Search | SearchResultsPage, WebSite | SearchAction | — |

## 4. SCHEMA VALIDATION

Before launch, validate all schema:
1. [ ] Google Rich Results Test (each page type)
2. [ ] Schema.org Validator
3. [ ] Google Search Console (schema errors)
4. [ ] No duplicate schema on same page
5. [ ] JSON-LD preferred over Microdata
6. [ ] No @id conflicts across pages
7. [ ] All URLs are absolute
8. [ ] Dates in ISO 8601 format
9. [ ] Prices with currency specified
10. [ ] Images referenced exist and are accessible
