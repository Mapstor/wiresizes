// The byline of the content and tool pages (D-18, moved to the foot of the page in WSZ-049, D-52): "By Marko Visic, BSc
// Physics · Updated {Month D, YYYY}", the page's last line, under its sources. The name links to /about; the date is the
// route's modified date in src/data/page-dates.json (D-17). One small muted line: the page passes the text and link classes
// of the surface it sits on. data-byline marks it for check-structure 20.
import Link from '@/components/look/SiteLink';
import { clsx } from 'clsx';
import { AUTHOR_CREDENTIAL, AUTHOR_NAME } from '@/lib/identity';
import { formatDate, pageDates } from '@/lib/page-dates';

interface BylineProps {
  /** The page's route, e.g. "/guides/nec-table-310-16". */
  route: string;
  className?: string;
  linkClassName?: string;
}

// The byline's link is always underlined: blue-600 next to the gray-600 byline text is 1.46:1, so colour alone does not
// mark it as a link (WCAG 1.4.1, WSZ-019).
const LINK_BASE = 'underline underline-offset-2';

export function Byline({
  route,
  className = 'text-sm text-gray-600',
  linkClassName = 'text-blue-600 hover:underline',
}: BylineProps) {
  const { modified } = pageDates(route);
  return (
    <p data-byline="" className={className}>
      By{' '}
      <Link href="/about" className={clsx(LINK_BASE, linkClassName)}>
        {AUTHOR_NAME}
      </Link>
      , {AUTHOR_CREDENTIAL} · Updated{' '}
      <time dateTime={modified} className="whitespace-nowrap">
        {formatDate(modified)}
      </time>
    </p>
  );
}
