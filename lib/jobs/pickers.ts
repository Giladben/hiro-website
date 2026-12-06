// "דרושים מלקטים" (/jobs/pickers): picking jobs from every field, found by the job's own
// title, role or teaser, since a picking job can sit under warehouse, logistics or a chain's
// distribution center. Counts and figures come from the open jobs on the page, so they stay
// true without editing; the general answers describe the role, not any one employer.

import { formatSalary, isNoExperience } from './labels'
import type { Faq } from './landing'
import { toHref } from './query'
import type { JobSummary, Salary, Taxonomy } from './types'

export const PICKERS_PATH = '/jobs/pickers'

// מלקט/ת, מלקטים, ליקוט, ללקט, picker/picking
const PICK = /מלקט|ליקוט|ללקט|picker|picking/i

export function isPicker(j: Pick<JobSummary, 'title' | 'teaser' | 'role'>) {
  return PICK.test(j.title) || PICK.test(j.role?.label ?? '') || PICK.test(j.teaser)
}

// The field pickers belong to in Hiro's catalog (today "מחסן"), matched by name so a renamed slug still works
const FIELD = /מחסן|ליקוט|מלקט/

export function isPickerField(label: string) {
  return FIELD.test(label)
}

/** The warehouse/picking field from the taxonomy: the matching category with the most open jobs. */
export function pickerFieldFrom(tax: Taxonomy) {
  const cats = tax.clusters.flatMap(c => c.categories).filter(c => [c.label, ...(c.synonyms ?? [])].some(isPickerField))
  const best = cats.sort((a, b) => b.count - a.count)[0]
  return best ? { slug: best.slug, label: best.label, count: best.count } : undefined
}

/** Picker jobs first by title (the clearest matches), then newest first. */
export function pickerJobs(catalog: JobSummary[]) {
  const inTitle = (j: JobSummary) => Number(PICK.test(j.title))
  return catalog.filter(isPicker).sort((a, b) => inTitle(b) - inTitle(a) || +new Date(b.publishedAt) - +new Date(a.publishedAt))
}

const count = (n: number, one: string, many: string) => (n === 1 ? one : `${n} ${many}`)

function topBy<T>(items: T[], key: (t: T) => string | undefined) {
  const m = new Map<string, { item: T; n: number }>()
  for (const i of items) {
    const k = key(i)
    if (!k) continue
    const c = m.get(k) ?? { item: i, n: 0 }
    c.n++
    m.set(k, c)
  }
  return [...m.values()].sort((a, b) => b.n - a.n)
}

export type PickerFacts = {
  n: number
  intro: string
  cities: { name: string; slug: string; n: number }[]
  /** The field most picking jobs are filed under, for the "all warehouse jobs" link */
  field?: { href: string; slug: string; label: string }
  hasNoExperience: boolean
  hasShifts: boolean
  faqs: Faq[]
}

export function pickerFacts(jobs: JobSummary[], categoryLabel: (slug: string) => string, fallback?: { slug: string; label: string }): PickerFacts {
  const n = jobs.length
  const cities = topBy(jobs.flatMap(j => j.locations), l => l.cityName).map(c => ({ name: c.item.cityName, slug: c.item.citySlug, n: c.n }))
  const cat = topBy(jobs, j => j.category.slug || undefined)[0]
  // With picking jobs, the field most of them sit in; with none, the warehouse field from the taxonomy
  const field = cat
    ? { href: toHref({ category: [cat.item.category.slug] }), slug: cat.item.category.slug, label: categoryLabel(cat.item.category.slug) || cat.item.category.label }
    : fallback && { href: toHref({ category: [fallback.slug] }), slug: fallback.slug, label: categoryLabel(fallback.slug) || fallback.label }

  const intro = n
    ? `כרגע יש ב-HirO ${count(n, 'משרה פתוחה אחת', 'משרות פתוחות')} למלקטים ולמלקטות`
      + (cities.length > 1 ? `, ב-${cities.length} ערים` : cities.length ? ` ב${cities[0].name}` : '')
      + '. ההגשה חינמית ונשלחת ישירות לצוות הגיוס של כל משרה.'
    : `כרגע אין ב-HirO משרות ליקוט פתוחות. משרות חדשות עולות כל הזמן${field ? `, ובינתיים אפשר לראות את המשרות הפתוחות בתחום ${field.label}` : ''}.`

  const faqs: Faq[] = [
    {
      q: 'מה עושים מלקטים במחסן?',
      a: 'מלקטים ומלקטות אוספים מוצרים מהמדפים לפי הזמנה, בודקים שהפריטים והכמויות נכונים ומכינים את ההזמנה למשלוח. במחסנים ממוחשבים עובדים עם מסופון, סורק ידני שמראה מה ללקט ומאיזה מיקום. העבודה פיזית: הליכה, עמידה והרמה לאורך המשמרת.',
    },
    {
      q: 'מה ההבדל בין מלקטים למחסנאים?',
      a: 'מחסנאים אחראים גם על קבלת סחורה, סידור, ספירות מלאי וניפוק. מלקטים מתמקדים בהכנת הזמנות. בחלק מהמשרות התפקידים משולבים, ולכן כדאי לקרוא את תיאור המשרה.',
      ...(field && { link: { href: field.href, label: `לכל המשרות בתחום ${field.label}` } }),
    },
  ]

  // Salary: only jobs that publish one, in the most common period
  const paid = jobs.filter(j => j.salary && (j.salary.min != null || j.salary.max != null))
  const period = topBy(paid, j => j.salary!.period)[0]?.item.salary!.period
  const same = paid.filter(j => j.salary!.period === period)
  if (period && same.length >= 2) {
    const range = formatSalary({ min: Math.min(...same.map(j => j.salary!.min ?? j.salary!.max!)), max: Math.max(...same.map(j => j.salary!.max ?? j.salary!.min!)), period, currency: 'ILS' } as Salary)
    faqs.push({ q: 'כמה מרוויחים מלקטים?', a: `ב-${same.length} מהמשרות כאן פורסם שכר, בטווח של ${range}.${same.length < n ? ' בשאר המשרות השכר לא פורסם במודעה, ואפשר לברר אותו מול צוות הגיוס.' : ''}` })
  } else if (n) {
    faqs.push({ q: 'כמה מרוויחים מלקטים?', a: 'ברוב המשרות כאן השכר לא פורסם במודעה, ואפשר לברר אותו מול צוות הגיוס. כשהשכר פורסם, הוא מופיע בכרטיס המשרה ובעמוד שלה.' })
  }

  if (n) {
    const noExp = jobs.filter(isNoExperience).length
    faqs.push({
      q: 'אפשר לעבוד בליקוט בלי ניסיון?',
      a: noExp
        ? `כן. ${noExp === 1 ? `משרה אחת מתוך ${n} מתאימה` : `${noExp} מתוך ${n} המשרות כאן מתאימות`} גם בלי ניסיון קודם, ואת העבודה עם המסופון לומדים בדרך כלל במקום.`
        : 'כרגע אף משרה כאן לא מסומנת כמתאימה בלי ניסיון. משרות חדשות עולות כל הזמן, וחלקן מתאימות גם בלי ניסיון.',
      ...(!noExp && { link: { href: toHref({ noExperience: true }), label: 'לכל המשרות ללא ניסיון' } }),
    })

    const shifts = jobs.filter(j => j.employmentType.includes('shifts')).length
    const part = jobs.filter(j => j.employmentType.includes('part_time')).length
    const parts = [shifts && (shifts === 1 ? 'משרה אחת במשמרות' : `${shifts} משרות במשמרות`), part && (part === 1 ? 'משרה חלקית אחת' : `${part} משרות חלקיות`)].filter(Boolean)
    faqs.push({
      q: 'יש משרות ליקוט במשמרות או במשרה חלקית?',
      a: parts.length
        ? `כן: ${parts.map((p, i) => (i ? (/^\d/.test(String(p)) ? 'ו-' : 'ו') + p : p)).join(' ')}. שעות העבודה מפורטות בעמוד של כל משרה.`
        : 'כרגע אף משרה כאן לא מסומנת כמשמרות או כמשרה חלקית. שעות העבודה מפורטות בעמוד של כל משרה.',
    })
  }

  faqs.push(
    {
      q: 'צריך רישיון מלגזה כדי לעבוד בליקוט?',
      a: 'לליקוט ידני לא. ליקוט בגובה עם כלי הרמה ועבודה על מלגזה דורשים רישיון או הסמכה, ובמשרות כאלה זה מופיע בדרך כלל בדרישות.',
    },
    {
      q: 'איך מגישים מועמדות, ומי המעסיק?',
      a: 'נכנסים למשרה וממלאים את טופס ההגשה בעמוד שלה. ההגשה נשלחת ישירות לצוות הגיוס של המשרה. בכרטיס של כל משרה כתוב מי מפרסם אותה: החברה עצמה, או משרד גיוס שמגייס עבורה. כשמגייס משרד גיוס, המעסיק בפועל יכול להיות החברה עצמה או חברת כוח אדם, וכדאי לברר את זה מול צוות הגיוס.',
    },
  )

  return { n, intro, cities, field, faqs, hasNoExperience: jobs.some(isNoExperience), hasShifts: jobs.some(j => j.employmentType.includes('shifts')) }
}
