import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Navbar } from '@/components/Navbar'
import { Footer } from '@/components/Footer'
import { AccessibilityWidget } from '@/components/AccessibilityWidget'
import { JobCard } from '@/components/jobs/JobCard'
import { labelsFrom } from '@/lib/jobs/labels'
import { toHref } from '@/lib/jobs/query'
import { faqLd } from '@/lib/jobs/landing'
import { PICKERS_PATH, pickerFacts, pickerFieldFrom, pickerJobs } from '@/lib/jobs/pickers'
import { getTaxonomy, jobsEnabled, jobsSource, listAllMatching } from '@/lib/jobs/source'
import s from '@/components/jobs/jobs.module.css'

/* "דרושים מלקטים": the open picking jobs from every field, with a short FAQ for pickers. */

// Same freshness as the jobs catalog it reads
export const revalidate = 300

// Below this many picking jobs the page also lists the warehouse field's other open jobs, so it never runs dry
const FEW = 3

async function load() {
  const [all, tax] = await Promise.all([listAllMatching({}), getTaxonomy()])
  const jobs = pickerJobs(all ?? [])
  const lx = labelsFrom(tax)
  const facts = pickerFacts(jobs, lx.category, pickerFieldFrom(tax))
  const shown = new Set(jobs.map(j => j.id))
  const more = jobs.length < FEW && facts.field
    ? ((await listAllMatching({ category: [facts.field.slug] })) ?? []).filter(j => !shown.has(j.id)).slice(0, 10)
    : []
  return { jobs, more, lx, facts }
}

export async function generateMetadata(): Promise<Metadata> {
  if (!jobsEnabled) return {}
  const { facts } = await load()
  // No count in the title: it changes all the time and a small number looks thin in results
  const title = facts.hasNoExperience ? 'דרושים מלקטים ומלקטות: עבודה בליקוט, גם ללא ניסיון' : 'דרושים מלקטים ומלקטות: עבודה בליקוט במחסנים ובמרכזי הפצה'
  const extras = [facts.hasNoExperience && 'ללא ניסיון', facts.hasShifts && 'במשמרות'].filter(Boolean).join(' ו')
  const description = facts.n
    ? `${facts.n === 1 ? 'משרת ליקוט פתוחה אחת' : `${facts.n} משרות ליקוט פתוחות`} במחסנים ובמרכזי הפצה${extras && facts.n > 1 ? `, חלקן ${extras}` : ''}. מה עושים מלקטים, שכר ושעות כפי שפורסמו בכל משרה, והגשה ישירה בחינם ב-HirO.`
    : 'משרות ליקוט במחסנים ובמרכזי הפצה ב-HirO: מה עושים מלקטים, שכר ושעות כפי שפורסמו בכל משרה, והגשה ישירה בחינם.'
  return {
    title,
    description,
    alternates: { canonical: PICKERS_PATH },
    openGraph: { title, description, url: PICKERS_PATH, type: 'website', locale: 'he_IL', images: [{ url: '/images/og-image.png', width: 1200, height: 630, alt: title }] },
    twitter: { card: 'summary_large_image', title, description, images: ['/images/og-image.png'] },
    // Indexed even with few or no picking jobs: the role FAQ stays useful and the page then shows the warehouse field's jobs
    robots: { index: jobsSource === 'api', follow: true },
  }
}

const SITE = 'https://hiro.co.il'
function breadcrumbLd(field?: { href: string; label: string }) {
  const items = [{ name: 'משרות', url: `${SITE}/jobs` }, ...(field ? [{ name: field.label, url: `${SITE}${field.href}` }] : []), { name: 'מלקטים', url: `${SITE}${PICKERS_PATH}` }]
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: it.url })),
  }).replace(/</g, '\\u003c')
}

export default async function PickersPage() {
  if (!jobsEnabled) notFound()
  const { jobs, more, lx, facts } = await load()
  // The page is rebuilt with the jobs catalog (every few minutes), so its render time is when the list was last checked
  const updated = new Date()

  return (
    <>
      <a href="#results" className="skip-link">דלג למשרות</a>
      <AccessibilityWidget />
      <Navbar />
      <main id="main-content" tabIndex={-1} className={s.page}>
        {jobsSource === 'fixtures' && (
          <p className={s.previewBanner} role="note">תצוגה מקדימה: המשרות בעמוד הזה הן נתוני דוגמה, עד לחיבור ה-API של HirO.</p>
        )}
        <header className={s.head}>
          <div className="wrap">
            <nav aria-label="פירורי לחם" className={s.crumbs}>
              <Link href="/jobs">משרות</Link><span aria-hidden="true"> / </span>{facts.field ? <><Link href={facts.field.href}>{facts.field.label}</Link><span aria-hidden="true"> / </span></> : null}<span aria-current="page">מלקטים</span>
            </nav>
            <h1 className={s.h1}>דרושים מלקטים ומלקטות</h1>
            <p className={s.lead}>{facts.intro}</p>
            {facts.field && (
              <p className={s.fieldLink}><Link className="link-u" href={facts.field.href}>לכל המשרות בתחום {facts.field.label} <span aria-hidden="true">←</span></Link></p>
            )}
            {facts.cities.length > 1 && (
              <ul className={s.landingLinks} aria-label="ערים עם משרות ליקוט">
                {facts.cities.slice(0, 8).map(c => <li key={c.slug}>{facts.field ? <Link href={toHref({ category: [facts.field.slug], city: [c.slug] })}>{c.name}</Link> : <span className={s.cityChip}>{c.name} ({c.n})</span>}</li>)}
              </ul>
            )}
          </div>
        </header>

        <div className={`wrap ${s.pickersCol}`}>
          <section id="results" className={s.resultsCol} aria-labelledby="results-h" tabIndex={-1}>
            <div className={s.resultsBar}>
              <h2 id="results-h" className={s.count}>{jobs.length ? <><b>{jobs.length.toLocaleString('he-IL')}</b> משרות ליקוט פתוחות</> : 'אין כרגע משרות ליקוט פתוחות'}</h2>
              <span className={s.updated}>עודכן <time dateTime={updated.toISOString()}>{updated.toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'Asia/Jerusalem' })}</time></span>
            </div>
            {jobs.length ? (
              <ol className={s.list}>
                {jobs.map(j => <li key={j.id}><JobCard job={j} lx={lx} /></li>)}
              </ol>
            ) : more.length ? null : (
              <div className={s.empty}>
                <b>משרות ליקוט חדשות עולות כל הזמן.</b>
                <p>בינתיים אפשר לראות את כל משרות המחסן, או לפתוח פרופיל ב-HirO ולקבל התראה כשתעלה משרה מתאימה.</p>
                <div className={s.emptyCtas}>
                  <Link href={facts.field?.href ?? '/jobs'} className="btn btn-ghost">{facts.field ? `לכל המשרות בתחום ${facts.field.label}` : 'לכל המשרות'}</Link>
                  <a href="https://app.hiro.co.il/candidate-portal/signup" className="btn btn-primary">פתיחת פרופיל בחינם</a>
                </div>
              </div>
            )}

            {more.length > 0 && facts.field && (
              <section aria-labelledby="more-h" className={s.moreJobs}>
                <div className={s.resultsBar}>
                  <h2 id="more-h" className={s.count}>{jobs.length ? "עוד משרות פתוחות" : "משרות פתוחות"} בתחום {facts.field.label}</h2>
                  <Link className="link-u" href={facts.field.href}>לכל המשרות <span aria-hidden="true">←</span></Link>
                </div>
                <ol className={s.list}>
                  {more.map(j => <li key={j.id}><JobCard job={j} lx={lx} /></li>)}
                </ol>
              </section>
            )}

            <aside className={s.profileCta}>
              <div>
                <b>לא מצאתם משרה מתאימה? תנו למשרות למצוא אתכם.</b>
                <p>פרופיל ב-HirO גלוי למגייסים שמחפשים בדיוק אתכם, ומרכז את כל ההגשות שלכם במקום אחד.</p>
              </div>
              <a href="https://app.hiro.co.il/candidate-portal/signup" className="btn btn-primary">פתיחת פרופיל בחינם <span className="arr" aria-hidden="true">←</span></a>
            </aside>

            <section className={s.landing} aria-labelledby="faq-h">
              <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: faqLd(facts.faqs) }} />
              <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: breadcrumbLd(facts.field) }} />
              <h2 id="faq-h">שאלות נפוצות על עבודה בליקוט</h2>
              <dl className={s.landingFaq}>
                {facts.faqs.map(f => (
                  <div key={f.q}>
                    <dt>{f.q}</dt>
                    <dd>{f.a}{f.link && <> <Link className="link-u" href={f.link.href}>{f.link.label} <span aria-hidden="true">←</span></Link></>}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </section>
        </div>
      </main>
      <Footer />
    </>
  )
}
