// NEC 680.11(A), wiring in the ground beside a pool (WSZ-056): the wiring methods the section calls suitable within 5 ft of the
// pool's inside wall, from data/verified/nec-680-2023.json. NFPA's Second Draft for the 2023 edition, rendered as 2023 text (D-09).
import data from '../../../data/verified/nec-680-2023.json';

export const NEC_680_11_DOMAIN = 'nec-680-11-underground';
const rule = data.rules.find((r) => r.ref === '680.11(A)');
if (!rule || !rule.status.startsWith('verified-sd2023')) throw new Error('nec-680-2023.json: 680.11(A) is not verified for 2023');
const values = rule.values as { within_ft: number; methods: string[] };
if (!values.methods.some((m) => m.startsWith('Jacketed Type MC')) || values.methods.some((m) => /\bUF\b|NM/.test(m))) {
  throw new Error('nec-680-2023.json: the methods of 680.11(A) no longer fit the burial page');
}
export const POOL_UNDERGROUND = { withinFt: values.within_ft, methods: values.methods };
