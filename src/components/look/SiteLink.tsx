'use client';

// The site's link (WSZ-049, D-48): Next's <Link> without its fetch-on-sight. By default Next loads the page behind every
// link that scrolls into view, and the footer lists every page, so one read page cost 109 extra requests and 2 to 3 MB of
// page data, and the same again each time Googlebot rendered it. Here the page behind a link loads once the reader points
// at it, touches it or tabs to it, which still gives the click a head start. Every page uses this instead of next/link
// (tests/wsz049-results-and-links.test.ts).
import { useState } from 'react';
import type { ComponentProps } from 'react';
import NextLink from 'next/link';

type SiteLinkProps = Omit<ComponentProps<typeof NextLink>, 'prefetch'>;

export default function SiteLink({ onMouseEnter, onTouchStart, onFocus, ...rest }: SiteLinkProps) {
  const [wanted, setWanted] = useState(false);
  return (
    <NextLink
      {...rest}
      prefetch={wanted ? null : false}
      onMouseEnter={(e) => {
        setWanted(true);
        onMouseEnter?.(e);
      }}
      onTouchStart={(e) => {
        setWanted(true);
        onTouchStart?.(e);
      }}
      onFocus={(e) => {
        setWanted(true);
        onFocus?.(e);
      }}
    />
  );
}
