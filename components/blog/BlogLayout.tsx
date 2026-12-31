import Link from 'next/link'
import { Navbar } from '@/components/Navbar'
import { Footer } from '@/components/Footer'
import { AccessibilityWidget } from '@/components/AccessibilityWidget'
import type { BlogPost } from '@/lib/blog-posts'

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('he-IL', { year: 'numeric', month: 'long', day: 'numeric' })
}

export function BlogLayout({ post }: { post: BlogPost }) {
  return (
    <>
      <a href="#main-content" className="skip-link">דלג לתוכן הראשי</a>
      <AccessibilityWidget />
      <Navbar />
      <main id="main-content" tabIndex={-1}>
        {/* Header */}
        <section style={{ background: 'var(--bg)', padding: '10rem 2rem 3.5rem', borderBottom: '1px solid var(--line)' }}>
          <div style={{ maxWidth: 760, margin: '0 auto' }}>
            <Link
              href="/blog"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text2)', textDecoration: 'none', fontSize: '0.88rem', fontWeight: 600, marginBottom: '1.5rem' }}
            >
              → כל המאמרים
            </Link>
            <span className="kicker">
              {post.category}
            </span>
            <h1 className="display-l" style={{ margin: '0 0 1.25rem', maxWidth: '20ch' }}>
              {post.title}
            </h1>
            <p style={{ fontSize: '1.02rem', color: 'var(--text2)', lineHeight: 1.8, marginBottom: '1.25rem' }}>{post.description}</p>
            <div style={{ display: 'flex', gap: '1rem', fontSize: '0.85rem', color: 'var(--text2)', flexWrap: 'wrap' }}>
              <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
              <span aria-hidden="true">·</span>
              <span>{post.readTime}</span>
            </div>
          </div>
        </section>

        {/* Body */}
        <section style={{ background: 'var(--bg)', padding: '3.5rem 2rem 5rem' }}>
          <div style={{ maxWidth: 760, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <p style={{ fontSize: '1.05rem', color: 'var(--text)', lineHeight: 1.85, marginBottom: '1.5rem', fontWeight: 500 }}>
              {post.intro}
            </p>

            {post.sections.map(s => (
              <article key={s.heading} style={{ marginBottom: '2rem' }}>
                <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text)', marginBottom: '0.85rem' }}>
                  {s.heading}
                </h2>
                {s.paragraphs?.map(p => (
                  <p key={p} style={{ fontSize: '0.98rem', color: 'var(--text2)', lineHeight: 1.85, marginBottom: '0.85rem' }}>
                    {p}
                  </p>
                ))}
                {s.table && (
                  <div style={{ overflowX: 'auto', margin: '0.5rem 0 0.85rem', border: '1px solid var(--line)', borderRadius: 10 }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.92rem', color: 'var(--text2)', lineHeight: 1.6 }}>
                      <thead>
                        <tr>
                          {s.table.headers.map(h => (
                            <th key={h} scope="col" style={{ textAlign: 'start', padding: '0.6rem 0.75rem', background: 'var(--bg-alt)', color: 'var(--text)', fontWeight: 700, borderBottom: '1px solid var(--line)', whiteSpace: 'nowrap' }}>
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {s.table.rows.map(r => (
                          <tr key={r.join('|')}>
                            {r.map((c, i) => (
                              <td key={i} style={{ padding: '0.55rem 0.75rem', borderBottom: '1px solid var(--line)', verticalAlign: 'top', minWidth: i === 0 ? 120 : 160, fontWeight: i === 0 ? 600 : 400, color: i === 0 ? 'var(--text)' : undefined }}>
                                {c}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {s.bullets && (
                  <ul style={{ listStyle: 'none', padding: 0, margin: '0.75rem 0 0', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                    {s.bullets.map(b => (
                      <li key={b} style={{ display: 'flex', gap: '0.6rem', alignItems: 'flex-start', fontSize: '0.98rem', color: 'var(--text2)', lineHeight: 1.8 }}>
                        <span aria-hidden="true" style={{ color: 'var(--p600)', fontWeight: 800, flexShrink: 0, marginTop: 2 }}>·</span>
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            ))}

            {/* FAQ (also FAQPage markup, see app/blog/[slug]/page.tsx) */}
            {post.faqs && post.faqs.length > 0 && (
              <section aria-labelledby="post-faq-h" style={{ marginBottom: '2rem' }}>
                <h2 id="post-faq-h" style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text)', marginBottom: '0.85rem' }}>
                  שאלות נפוצות
                </h2>
                <dl style={{ margin: 0 }}>
                  {post.faqs.map(f => (
                    <div key={f.q} style={{ padding: '0.9rem 0', borderBottom: '1px solid var(--line)' }}>
                      <dt style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text)', marginBottom: '0.35rem' }}>{f.q}</dt>
                      <dd style={{ margin: 0, fontSize: '0.98rem', color: 'var(--text2)', lineHeight: 1.8 }}>
                        {f.a}{f.link && <> <Link className="link-u" href={f.link.href}>{f.link.label}</Link></>}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}

            {/* Sources: external pages the post's facts come from */}
            {post.sources && post.sources.length > 0 && (
              <section aria-labelledby="post-sources-h" style={{ marginBottom: '2rem' }}>
                <h2 id="post-sources-h" style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text)', marginBottom: '0.6rem' }}>
                  מקורות
                </h2>
                {post.sourcesNote && (
                  <p style={{ fontSize: '0.92rem', color: 'var(--text2)', lineHeight: 1.7, margin: '0 0 0.5rem' }}>{post.sourcesNote}</p>
                )}
                <ul style={{ paddingInlineStart: '1.2rem', margin: 0, display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.92rem', color: 'var(--text2)' }}>
                  {post.sources.map(src => (
                    <li key={src.url}>
                      <a className="link-u" href={src.url} target="_blank" rel="noopener noreferrer" dir="auto">{src.label}</a>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Related reading: internal links */}
            {post.related && post.related.length > 0 && (
              <nav aria-labelledby="post-related-h" style={{ marginBottom: '1.5rem' }}>
                <h2 id="post-related-h" style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text)', marginBottom: '0.6rem' }}>
                  להמשך קריאה
                </h2>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                  {post.related.map(r => (
                    <li key={r.href}>
                      <Link className="link-u" href={r.href} style={{ fontSize: '0.98rem' }}>{r.label}</Link>
                    </li>
                  ))}
                </ul>
              </nav>
            )}

            {/* CTA */}
            <div
              style={{
                background: 'var(--dark)',
                borderRadius: 20,
                padding: '2rem',
                marginTop: '1rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.75rem',
              }}
            >
              <p style={{ fontSize: '0.95rem', color: 'rgba(240,238,255,0.75)', lineHeight: 1.7 }}>{post.ctaText}</p>
              <Link
                href={post.ctaHref}
                style={{
                  alignSelf: 'flex-start',
                  background: 'var(--p600)',
                  color: '#fff',
                  padding: '0.75rem 1.5rem',
                  borderRadius: 10,
                  fontSize: '0.9rem',
                  fontWeight: 700,
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                }}
              >
                {post.ctaLabel} <span aria-hidden>←</span>
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
