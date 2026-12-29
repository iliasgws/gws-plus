import { getConfig } from './config.js';

const FRENCH_MONTHS = [
  'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
  'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
];

// Quirk Boti : juin est abrégé « Jui » dans les cartes devoirs.
const FRENCH_MONTHS_SHORT = [
  'Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jui',
  'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc',
];

const ENGLISH_MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const FRENCH_WEEKDAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];

export type ZonedParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};

export function zonedParts(value: Date | string, timeZone = getConfig().timezone): ZonedParts {
  const date = value instanceof Date ? value : new Date(value);
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const map: Record<string, number> = {};
  for (const p of parts) {
    if (p.type !== 'literal') map[p.type] = Number(p.value);
  }
  return {
    year: map.year,
    month: map.month,
    day: map.day,
    hour: map.hour === 24 ? 0 : map.hour,
    minute: map.minute,
    second: map.second,
  };
}

export function todayIso(now: Date = new Date(), timeZone = getConfig().timezone): string {
  const p = zonedParts(now, timeZone);
  return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
}

export function toIsoDateString(value: string | Date | null | undefined): string {
  if (!value) return '';
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return '';
    // Les colonnes SQL `date` reviennent de pg en Date à minuit UTC.
    return utcDateToIso(value);
  }
  const s = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const slash = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);
  if (slash) return `${slash[3]}-${slash[2].padStart(2, '0')}-${slash[1].padStart(2, '0')}`;
  const parsed = new Date(s);
  return Number.isNaN(parsed.getTime()) ? '' : utcDateToIso(parsed);
}

export function parseIsoDate(iso: string | Date): { year: number; month: number; day: number } | null {
  const normalized = toIsoDateString(iso);
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(normalized.trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

export function isoToUtcDate(iso: string): Date {
  const p = parseIsoDate(iso);
  if (!p) return new Date(Number.NaN);
  return new Date(Date.UTC(p.year, p.month - 1, p.day));
}

export function utcDateToIso(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
}

export function addDaysIso(iso: string, days: number): string {
  const d = isoToUtcDate(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return utcDateToIso(d);
}

export function dayOfWeekIso(iso: string): number {
  const day = isoToUtcDate(iso).getUTCDay();
  return day === 0 ? 7 : day; // 1 = lundi ... 7 = dimanche
}

export function mondayOfIso(iso: string): string {
  const dow = dayOfWeekIso(iso);
  return addDaysIso(iso, -(dow - 1));
}

export function parseLooseDate(value: unknown): string | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return todayIso(value);
  }
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (parseIsoDate(trimmed)) return trimmed.slice(0, 10);
  const slash = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(trimmed);
  if (slash) {
    return `${slash[3]}-${slash[2].padStart(2, '0')}-${slash[1].padStart(2, '0')}`;
  }
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) return todayIso(parsed);
  return null;
}

export function frDateFull(iso: string | Date | null | undefined): string {
  if (!iso) return '';
  const p = parseIsoDate(iso);
  if (!p) return '';
  return `${String(p.day).padStart(2, '0')} ${FRENCH_MONTHS[p.month - 1]} ${p.year}`;
}

export function frDateNumeric(iso: string | Date | null | undefined): string {
  if (!iso) return '';
  const p = parseIsoDate(iso);
  if (!p) return '';
  return `${String(p.day).padStart(2, '0')}/${String(p.month).padStart(2, '0')}/${p.year}`;
}

export function frDateEnglishShort(iso: string | Date | null | undefined): string {
  if (!iso) return '';
  const p = parseIsoDate(iso);
  if (!p) return '';
  return `${String(p.day).padStart(2, '0')} ${ENGLISH_MONTHS_SHORT[p.month - 1]} ${p.year}`;
}

export function frDateLe(iso: string | Date | null | undefined): string {
  const value = frDateEnglishShort(iso);
  return value ? `Le ${value}` : '';
}

export function frDayLabel(iso: string | Date | null | undefined): string {
  if (!iso) return '';
  const normalized = toIsoDateString(iso);
  const p = parseIsoDate(normalized);
  if (!p) return '';
  const dow = dayOfWeekIso(normalized);
  return FRENCH_WEEKDAYS[dow - 1] ?? '';
}

export function frDateCard(iso: string | Date | null | undefined): Record<string, string> | null {
  if (!iso) return null;
  const p = parseIsoDate(iso);
  if (!p) return null;
  return {
    mois: FRENCH_MONTHS_SHORT[p.month - 1],
    jour: String(p.day).padStart(2, '0'),
    jourLabel: frDayLabel(iso),
    annee: String(p.year),
  };
}

export function frPublication(iso: string | Date | null | undefined): string {
  if (!iso) return '';
  const p = parseIsoDate(iso);
  if (!p) return '';
  return `Publié le ${p.year} ${FRENCH_MONTHS[p.month - 1]} ${String(p.day).padStart(2, '0')}`;
}

export function frDateTimeDisplay(value: Date | string | null | undefined): string {
  if (!value) return '';
  const p = zonedParts(value);
  return `📥 le ${String(p.day).padStart(2, '0')}/${String(p.month).padStart(2, '0')}/${p.year} à ${String(p.hour).padStart(2, '0')}:${String(p.minute).padStart(2, '0')}`;
}

export function frDateTimeShort(value: Date | string | null | undefined): string {
  if (!value) return '';
  const p = zonedParts(value);
  return `${String(p.day).padStart(2, '0')}/${String(p.month).padStart(2, '0')}/${String(p.year).slice(-2)} ${String(p.hour).padStart(2, '0')}h${String(p.minute).padStart(2, '0')}`;
}

export function frDateTimeIso(value: Date | string | null | undefined): string {
  if (!value) return '';
  const p = zonedParts(value);
  return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')} ${String(p.hour).padStart(2, '0')}:${String(p.minute).padStart(2, '0')}:${String(p.second).padStart(2, '0')}`;
}

export function frSentFragment(value: Date | string | null | undefined, authorName?: string | null): string {
  if (!value) return '';
  const p = zonedParts(value);
  const stamp = `${String(p.day).padStart(2, '0')} ${ENGLISH_MONTHS_SHORT[p.month - 1]} ${p.year} à ${String(p.hour).padStart(2, '0')}:${String(p.minute).padStart(2, '0')}`;
  return authorName ? `${authorName} - ${stamp}` : ` - ${stamp}`;
}

export function frDateLabelWeek(isoStart: string, isoEnd: string): string {
  return `Du  ${isoStart.replaceAll('-', '/')} Au  ${isoEnd.replaceAll('-', '/')}`;
}

export function weekDaysIso(mondayIso: string): string[] {
  return Array.from({ length: 6 }, (_, i) => addDaysIso(mondayIso, i));
}

export function nowIso(): string {
  return new Date().toISOString();
}
