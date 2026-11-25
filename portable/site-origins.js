// Production addresses and the exact predecessors used for existing account records.
export const WORK_ORIGIN = 'https://snowdesktop.julian-koeser.chatgpt.site';
export const VERCEL_ORIGIN = 'https://snowdesktop.vercel.app';
export const FORMER_WORK_ORIGIN = 'https://snowdestop-aqua.julian-koeser.chatgpt.site';
export const FORMER_VERCEL_ORIGIN = 'https://snowdestop.vercel.app';

export function canonicalOrigin(origin) {
  if (origin === FORMER_WORK_ORIGIN) return WORK_ORIGIN;
  if (origin === FORMER_VERCEL_ORIGIN) return VERCEL_ORIGIN;
  return origin;
}

export function previousOrigin(origin) {
  if (origin === WORK_ORIGIN) return FORMER_WORK_ORIGIN;
  if (origin === VERCEL_ORIGIN) return FORMER_VERCEL_ORIGIN;
  return null;
}
