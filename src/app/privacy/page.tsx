import type { Metadata } from 'next';
import { formatDate, pageDates } from '@/lib/page-dates';
import { BasicPageSchema } from '@/components/seo/BasicPageSchema';
import { PageTitle } from '@/components/look/PageTitle';
import { LOOK_H2, LOOK_PAGE } from '@/components/look/styles';

// Copy from research/trust-pages-copy.md (/privacy), rendered verbatim.
const TITLE = 'Privacy notice';
const DESCRIPTION =
  'What wiresizes.com collects, which services process it, the legal basis, and how to use your data protection rights.';
// "Last updated": the route's modified date in src/data/page-dates.json (D-17).
const UPDATED = pageDates('/privacy').modified;

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: {
    canonical: '/privacy'
  },
  openGraph: {
    type: 'website',
    siteName: 'WireSizes.com',
    title: TITLE,
    description: DESCRIPTION,
    url: 'https://wiresizes.com/privacy',
    images: ['/opengraph-image'],
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
  },
};

export default function PrivacyPage() {
  return (
    <div className={LOOK_PAGE}>
    <div className="container pb-16">
      <header className="pt-10 sm:pt-12">
        <PageTitle main="Privacy notice" />
      </header>
      <div className="mt-10 max-w-[35rem] space-y-6 text-[17px] leading-[1.65] text-ink">
        <p className="text-[15px] text-cut-muted">
          Last updated: <time dateTime={UPDATED}>{formatDate(UPDATED)}</time>
        </p>

        <h2 className={`${LOOK_H2} pt-6`}>Who is responsible</h2>
        <p>
          Moving Data Systems d.o.o., Smolnik 62, 2342 Ruše, Slovenia (company registration number 9041273000, VAT
          ID SI94001154), publishes wiresizes.com and is the controller of the personal data described here.
          Contact: info@wiresizes.com.
        </p>

        <h2 className={`${LOOK_H2} pt-6`}>What runs on this site</h2>
        <ul className="list-disc space-y-3 pl-6 marker:text-cut-line">
          <li>
            <strong>Hosting (Vercel).</strong> Vercel Inc. hosts the site. To deliver pages and protect the service,
            {" Vercel's"} servers receive your IP address and the details your browser sends with each request.
          </li>
          <li>
            <strong>Vercel Speed Insights.</strong> Measures how fast pages load, without cookies. It records the
            page, the browser, the operating system, the device type, the network speed, the country and the timing
            values.
          </li>
          <li>
            <strong>Google Analytics 4.</strong>
            {" Google's"} analytics service, used to see which pages people read, which calculators give them an answer and whether the practice test is used. It sets two cookies in your
            browser: <code>_ga</code>, used to distinguish users, and <code>_ga_T871GVJZE2</code>, used to keep
            session state. Both expire after 2 years. Google receives your IP address and the page details and may
            process them outside the EU. Event data is kept for the retention period set in our Google Analytics
            account. If you visit from the EU, the EEA, the UK or Switzerland, Google Analytics runs only after you
            accept it in the cookie banner. Elsewhere it runs when a page loads. You can change your choice at any
            time under &quot;Cookie settings&quot; at the bottom of every page. Your choice is stored in your browser,
            so the banner does not come back on every page.
          </li>
          <li>
            <strong>Microsoft Clarity.</strong>
            {" Microsoft's"} tool for finding where pages give people trouble: it draws maps of where visitors click,
            tap and scroll, and it can replay a visit by redrawing the page as it changed.
            <ul className="mt-3 list-[circle] space-y-2 pl-6 marker:text-cut-line">
              <li>
                When it runs: only in a browser set to English in a U.S. time zone, only where Google Analytics runs
                (in the EU, the EEA, the UK and Switzerland, that means after you accept analytics in the cookie
                banner), and never when your browser sends a Global Privacy Control or Do Not Track signal.
              </li>
              <li>
                What it receives: your IP address, the address of each page you view, the page&apos;s layout and text
                as your browser drew it, pointer movements, clicks, taps, scrolling, window size, script errors, and
                your browser, operating system and device type. With the masking this site uses (Clarity&apos;s
                default), numbers, email addresses and anything you type into a field reach Microsoft only as masked
                characters.
              </li>
              <li>
                Where it goes: the code loads from <code>www.clarity.ms</code> and <code>scripts.clarity.ms</code>,
                what it records goes to Microsoft at addresses under <code>clarity.ms</code>, and it also contacts{' '}
                <code>c.bing.com</code>, where Microsoft keeps its browser ID in step across its sites. Microsoft may
                process this data outside the EU.
              </li>
              <li>
                Cookies: <code>_clck</code>, a random ID that ties your visits to this site together (it expires after
                1 year), and <code>_clsk</code>, which joins the pages of one visit into one replay (1 day). Where
                your browser allows cookies from other sites, Microsoft also sets its own under{' '}
                <code>clarity.ms</code> and <code>bing.com</code>: <code>CLID</code>, <code>MUID</code>,{' '}
                <code>MR</code>, <code>SM</code>, <code>SRM_B</code> and <code>ANONCHK</code>. Microsoft says{' '}
                <code>MUID</code> identifies browsers across its sites and is used for advertising, site analytics and
                other operational purposes.
              </li>
              <li>
                Advertising: this site tells Clarity that advertising use is denied, and Microsoft says Clarity then
                shares no data with Microsoft Ads.
              </li>
              <li>
                How long Microsoft keeps it: replay data for 30 days, and the click and scroll data behind its maps
                for 9 months.
              </li>
              <li>
                Turning it off: Reject under &quot;Cookie settings&quot; stops Clarity on the page and deletes{' '}
                <code>_clck</code> and <code>_clsk</code>. Microsoft&apos;s own cookies can be deleted only in your
                browser&apos;s settings.
              </li>
            </ul>
          </li>
          <li>
            <strong>The electrician practice test.</strong> It keeps your answers in this browser tab, so reloading the page does not lose them, and they are gone when you close the tab. They are not sent to us, but a
            Clarity replay can show which answers you clicked.
          </li>
        </ul>
        <p>
          The site has no ads, no comments, no accounts and no contact form. If you email us, we use your message
          and address only to reply.
        </p>

        <h2 className={`${LOOK_H2} pt-6`}>Legal basis</h2>
        <p>
          Hosting and Vercel Speed Insights: our legitimate interest in running a working website and knowing how
          fast its pages load (Article 6(1)(f) GDPR). Google Analytics and
          Microsoft Clarity: your consent where the banner asks for it (Article 6(1)(a) GDPR; for the cookies, the
          consent rule of the Slovenian Electronic Communications Act, ZEKom-2), and elsewhere our legitimate interest
          in knowing which pages are read and where they give people trouble (Article 6(1)(f) GDPR). Email: replying
          to you (Article 6(1)(f) GDPR).
        </p>

        <h2 className={`${LOOK_H2} pt-6`}>Your rights</h2>
        <p>
          You can ask for access to your data, correction, erasure, restriction of processing and a copy in a
          portable format, and you can object to processing based on legitimate interest. You can withdraw your
          consent to Google Analytics and Microsoft Clarity at any time under &quot;Cookie settings&quot;; this does
          not affect processing before the withdrawal. Write to info@wiresizes.com. You can also complain to the Information
          Commissioner of the Republic of Slovenia (Informacijski pooblaščenec, www.ip-rs.si) or to the data
          protection authority where you live.
        </p>
      </div>
      <BasicPageSchema path="/privacy" name={TITLE} description={DESCRIPTION} />
    </div>
    </div>
  );
}
