// A link from a guide or calculator to the practice test with a fresh set of questions on its topic (WSZ-058). The topics travel in the
// hash, which the test reads when it opens, so no address beside the page's own exists for search engines. Server component.
import type { ReactNode } from 'react';
import Link from '@/components/look/SiteLink';
import { LOOK_LINK } from '@/components/look/styles';
import type { TopicId } from '@/lib/practice/types';

/** `master` for questions that only a master test asks, such as the ground of upsized wires. */
export function PracticeLink({ topics, master = false, children }: { topics: TopicId[]; master?: boolean; children: ReactNode }) {
  return (
    <Link href={`/guides/electrician-practice-test#topics=${topics.join('.')}${master ? '&level=master' : ''}`} className={LOOK_LINK}>
      {children}
    </Link>
  );
}
