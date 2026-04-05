import { APP_URL } from "@/lib/constants";

interface StructuredDataProps {
  user: {
    fullName: string;
    username: string;
    bio: string | null;
    avatarUrl: string | null;
    bookingPrice: number;
    bookingDuration: number;
    currency: string;
  };
}

export function StructuredData({ user }: StructuredDataProps) {
  const personSchema = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: user.fullName,
    url: `${APP_URL}/${user.username}`,
    ...(user.avatarUrl && { image: user.avatarUrl }),
    ...(user.bio && { description: user.bio }),
  };

  const serviceSchema = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: `${user.bookingDuration}-minute session with ${user.fullName}`,
    provider: {
      "@type": "Person",
      name: user.fullName,
    },
    ...(user.bio && { description: user.bio }),
    ...(user.bookingPrice > 0 && {
      offers: {
        "@type": "Offer",
        price: (user.bookingPrice / 100).toFixed(2),
        priceCurrency: user.currency.toUpperCase(),
      },
    }),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceSchema) }}
      />
    </>
  );
}
