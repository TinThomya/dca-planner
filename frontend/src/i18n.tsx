// Minimal Thai / English translation without an extra library.
// - `messages` holds every UI string for both languages (same keys).
// - <LanguageProvider> keeps the current language in state and in localStorage,
//   so the choice survives a page refresh.
// - useI18n() gives components `t(key, params)` plus locale-aware formatters.
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

export type Lang = 'en' | 'th'

const en = {
  appTitle: 'DCA Planner & Saver',
  appTagline: 'See how steady monthly investing compounds over time.',
  language: 'Language',

  formTitle: 'Plan your DCA',
  initialLabel: 'Initial lump sum',
  initialHint: 'Optional, invested on day one',
  monthlyLabel: 'Monthly investment',
  monthlyHint: 'Added at the end of each month',
  yearsLabel: 'Duration',
  yearsHint: '1 to 50 years',
  yearsSuffix: 'years',
  rateLabel: 'Expected annual return',
  rateHint: '0 to 100',
  calculate: 'Calculate',
  calculating: 'Calculating',

  errRequired: 'Required',
  errNumber: 'Enter a number',
  errNegative: 'Cannot be negative',
  errPositive: 'Must be more than 0',
  errTooLarge: 'Too large',
  errWholeYears: 'Whole years only',
  errYearsRange: 'Between 1 and {max}',
  errRateMax: 'At most {max}%',
  errNameRequired: 'Give the plan a name',
  errNameLength: 'At most {max} characters',

  placeholderTitle: 'Your results will appear here',
  placeholderText: 'Enter your plan on the left and press Calculate, or open a saved plan.',
  projection: 'Projection',
  describeLump: '{amount} upfront + ',
  describe: '{lump}{monthly}/month for {years} years at {rate}%',
  savedOn: 'saved {date}',

  totalPrincipal: 'Total principal',
  compoundProfit: 'Compound profit',
  totalValue: 'Total value',
  tabChart: 'Chart',
  tabTable: 'Yearly table',
  colYear: 'Year',
  colPrincipal: 'Principal',
  colProfit: 'Profit',
  colValue: 'Value',
  chartYear: 'Year',
  chartYearN: 'Year {year}',
  chartValue: 'Portfolio value',
  chartPrincipal: 'Principal invested',

  namePlaceholder: 'Name this plan',
  savePlan: 'Save plan',
  saving: 'Saving…',
  saved: 'Saved “{name}”',

  savedPlans: 'Saved plans',
  loadingPlans: 'Loading plans…',
  noPlans: 'No saved plans yet. Calculate a plan and save it to see it here.',
  retry: 'Retry',
  perMonth: '/mo',
  yearsShort: 'y',
  delete: 'Delete',
  deleting: 'Deleting…',
  cancel: 'Cancel',
  confirmDelete: 'Delete this plan?',
  deletePlanAria: 'Delete {name}',
  planDeleted: 'Plan deleted',
  navCalculator: 'Calculator',
  navPlans: 'Saved plans',
  searchPlaceholder: 'Search plans by name',
  sortNewest: 'Newest first',
  sortOldest: 'Oldest first',
  sortValue: 'Highest value',
  sortName: 'Name A–Z',
  sortLabel: 'Sort',
  noMatches: 'No plans match “{query}”.',
  showingCount: '{shown} of {total} plans',
  backToPlans: '← Back to saved plans',
  viewPlan: 'View plan',
  goCalculate: 'Go to calculator',
  loadingPlan: 'Loading plan…',

  errServerDown: 'Cannot reach the server. Is the backend running?',
  errNotFound: 'That plan no longer exists.',
  errInvalidInput: 'Some values are invalid. Please check the highlighted fields.',
  errGeneric: 'Something went wrong. Please try again.',
}

export type MessageKey = keyof typeof en

const th: Record<MessageKey, string> = {
  appTitle: 'DCA Planner & Saver',
  appTagline: 'ดูว่าการลงทุนสม่ำเสมอทุกเดือนเติบโตแบบทบต้นอย่างไร',
  language: 'ภาษา',

  formTitle: 'วางแผน DCA ของคุณ',
  initialLabel: 'เงินลงทุนก้อนแรก',
  initialHint: 'ไม่บังคับ ลงทุนตั้งแต่วันแรก',
  monthlyLabel: 'เงินลงทุนรายเดือน',
  monthlyHint: 'ลงทุนเพิ่มทุกสิ้นเดือน',
  yearsLabel: 'ระยะเวลา',
  yearsHint: '1 ถึง 50 ปี',
  yearsSuffix: 'ปี',
  rateLabel: 'ผลตอบแทนที่คาดหวังต่อปี',
  rateHint: '0 ถึง 100',
  calculate: 'คำนวณ',
  calculating: 'กำลังคำนวณ',

  errRequired: 'กรุณากรอกข้อมูล',
  errNumber: 'กรุณากรอกเป็นตัวเลข',
  errNegative: 'ต้องไม่ติดลบ',
  errPositive: 'ต้องมากกว่า 0',
  errTooLarge: 'ค่ามากเกินไป',
  errWholeYears: 'กรอกเป็นจำนวนปีเต็มเท่านั้น',
  errYearsRange: 'ระหว่าง 1 ถึง {max} ปี',
  errRateMax: 'ไม่เกิน {max}%',
  errNameRequired: 'กรุณาตั้งชื่อแผน',
  errNameLength: 'ไม่เกิน {max} ตัวอักษร',

  placeholderTitle: 'ผลลัพธ์จะแสดงที่นี่',
  placeholderText: 'กรอกแผนทางซ้ายแล้วกดคำนวณ หรือเปิดแผนที่บันทึกไว้',
  projection: 'ผลการคาดการณ์',
  describeLump: 'ก้อนแรก {amount} + ',
  describe: '{lump}เดือนละ {monthly} เป็นเวลา {years} ปี ผลตอบแทน {rate}%',
  savedOn: 'บันทึกเมื่อ {date}',

  totalPrincipal: 'เงินต้นรวม',
  compoundProfit: 'กำไรจากดอกเบี้ยทบต้น',
  totalValue: 'มูลค่าพอร์ตรวม',
  tabChart: 'กราฟ',
  tabTable: 'ตารางรายปี',
  colYear: 'ปีที่',
  colPrincipal: 'เงินต้น',
  colProfit: 'กำไร',
  colValue: 'มูลค่า',
  chartYear: 'ปี',
  chartYearN: 'ปีที่ {year}',
  chartValue: 'มูลค่าพอร์ต',
  chartPrincipal: 'เงินต้นที่ลงทุน',

  namePlaceholder: 'ตั้งชื่อแผนนี้',
  savePlan: 'บันทึกแผน',
  saving: 'กำลังบันทึก…',
  saved: 'บันทึก “{name}” แล้ว',

  savedPlans: 'แผนที่บันทึกไว้',
  loadingPlans: 'กำลังโหลดแผน…',
  noPlans: 'ยังไม่มีแผนที่บันทึกไว้ ลองคำนวณแล้วบันทึกแผนดูสิ',
  retry: 'ลองอีกครั้ง',
  perMonth: '/เดือน',
  yearsShort: ' ปี',
  delete: 'ลบ',
  deleting: 'กำลังลบ…',
  cancel: 'ยกเลิก',
  confirmDelete: 'ยืนยันการลบแผนนี้?',
  deletePlanAria: 'ลบ {name}',
  planDeleted: 'ลบแผนแล้ว',
  navCalculator: 'คำนวณ',
  navPlans: 'แผนที่บันทึกไว้',
  searchPlaceholder: 'ค้นหาแผนจากชื่อ',
  sortNewest: 'ใหม่สุดก่อน',
  sortOldest: 'เก่าสุดก่อน',
  sortValue: 'มูลค่าสูงสุด',
  sortName: 'ชื่อ ก–ฮ / A–Z',
  sortLabel: 'เรียงตาม',
  noMatches: 'ไม่พบแผนที่ตรงกับ “{query}”',
  showingCount: 'แสดง {shown} จาก {total} แผน',
  backToPlans: '← กลับไปหน้าแผนที่บันทึกไว้',
  viewPlan: 'ดูแผนนี้',
  goCalculate: 'ไปหน้าคำนวณ',
  loadingPlan: 'กำลังโหลดแผน…',

  errServerDown: 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ Backend เปิดอยู่หรือไม่?',
  errNotFound: 'ไม่พบแผนนี้แล้ว',
  errInvalidInput: 'ข้อมูลบางช่องไม่ถูกต้อง กรุณาตรวจสอบช่องที่ไฮไลต์',
  errGeneric: 'เกิดข้อผิดพลาด กรุณาลองใหม่',
}

const messages: Record<Lang, Record<MessageKey, string>> = { en, th }
const LOCALES: Record<Lang, string> = { en: 'en-US', th: 'th-TH' }
const STORAGE_KEY = 'dca-lang'

export type TFunction = (key: MessageKey, params?: Record<string, string | number>) => string

interface I18n {
  lang: Lang
  setLang: (lang: Lang) => void
  t: TFunction
  formatMoney: (n: number) => string
  formatCompact: (n: number) => string
  formatDate: (iso: string) => string
  formatShortDate: (iso: string) => string
  locale: string
}

const I18nContext = createContext<I18n | null>(null)

function initialLang(): Lang {
  const saved = localStorage.getItem(STORAGE_KEY)
  if (saved === 'en' || saved === 'th') return saved
  return navigator.language.startsWith('th') ? 'th' : 'en'
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(initialLang)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, lang)
    document.documentElement.lang = lang // correct fonts / screen-reader language
  }, [lang])

  const value = useMemo<I18n>(() => {
    const locale = LOCALES[lang]
    const money = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    const compact = new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 })

    // Replace {name} placeholders with values from `params`.
    const t: TFunction = (key, params) =>
      messages[lang][key].replace(/\{(\w+)\}/g, (_, p) => String(params?.[p] ?? `{${p}}`))

    return {
      lang,
      locale,
      setLang,
      t,
      formatMoney: (n) => money.format(n),
      formatCompact: (n) => compact.format(n),
      formatDate: (iso) => new Date(iso).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' }),
      formatShortDate: (iso) => new Date(iso).toLocaleDateString(locale, { dateStyle: 'medium' }),
    }
  }, [lang])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

// useI18n is a hook, not a component; keeping it next to its Provider is intentional.
// oxlint-disable-next-line react/only-export-components
export function useI18n(): I18n {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n must be used inside <LanguageProvider>')
  return ctx
}

export function LanguageSwitcher() {
  const { lang, setLang, t } = useI18n()
  return (
    <div className="lang-switch" role="group" aria-label={t('language')}>
      {(['th', 'en'] as const).map((l) => (
        <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)}>
          {l === 'th' ? 'ไทย' : 'EN'}
        </button>
      ))}
    </div>
  )
}
