// Source snapshot matches the public evidence manifest; Vite cannot import
// modules from public/. No evidence contents or attribution are changed.
import manifest from './verified-evidence.json';

export const VERIFIED_OUTPUTS = manifest.cases;

export const VERIFIED_EXAMPLES = manifest.cases.filter((item) =>
  ['NB-05', 'NB-07', 'NB-16', 'NB-17'].includes(item.caseId)
);
export const CHINESE_VERIFIED_EXAMPLES = manifest.cases.filter((item) =>
  ['NB-05', 'NB-06', 'NB-07', 'NB-08'].includes(item.caseId)
);
