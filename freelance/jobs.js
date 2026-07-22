import { exec } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OPEN = process.argv.includes('open') || process.argv.includes('--open');

// 5 curated high-intent searches tuned to your REAL proven stack (Laravel/PHP) + Flutter/ASP.NET.
// Lead with Laravel/PHP because that's what your portfolio demonstrates.
const SEARCHES = [
  { name: 'Laravel / PHP web app (your strongest)', kw: 'laravel developer', min: 250, max: 6000 },
  { name: 'ERP / management system', kw: 'management system', min: 500, max: 8000 },
  { name: 'Custom web app / dashboard', kw: 'web application', min: 300, max: 6000 },
  { name: 'Flutter mobile app', kw: 'flutter app', min: 500, max: 6000 },
  { name: 'ASP.NET / .NET backend', kw: 'asp.net', min: 500, max: 6000 },
];

function upworkUrl(s) {
  const q = encodeURIComponent(s.kw);
  return `https://www.upwork.com/nx/search/jobs/?q=${q}&sort=recency&payment_verified=1&budget=${s.min}-${s.max}`;
}
function contraUrl(s) {
  return `https://contra.com/explore?query=${encodeURIComponent(s.kw)}`;
}

function openUrl(url) {
  try {
    if (process.platform === 'win32') exec(`start "" "${url}"`);
    else if (process.platform === 'darwin') exec(`open "${url}"`);
    else exec(`xdg-open "${url}"`);
  } catch {}
}

const lines = [];
lines.push('# Upwork / Contra — saved searches for fresh website jobs');
lines.push('');
lines.push('Open these daily. Apply ONLY to jobs posted in the last ~2 hours with < 10 proposals.');
lines.push('Then run `npm run proposal`, paste the job, and submit the generated proposal.\n');

let md = lines.join('\n') + '\n';

SEARCHES.forEach((s, i) => {
  const uw = upworkUrl(s);
  const co = contraUrl(s);
  console.log(`\n[${i + 1}] ${s.name}  ($${s.min}-${s.max})`);
  console.log('    Upwork: ' + uw);
  console.log('    Contra: ' + co);
  md += `## ${i + 1}. ${s.name}  ($${s.min}-${s.max})\n`;
  md += `- Upwork: ${uw}\n`;
  md += `- Contra: ${co}\n\n`;
  if (OPEN) {
    openUrl(uw);
    console.log('    -> opening in browser');
  }
});

const outFile = join(__dirname, 'job-searches.md');
writeFileSync(outFile, md);
console.log(`\nSaved list -> ${outFile}`);
if (!OPEN) {
  console.log('\nTip: run `npm run jobs -- open` to open all 5 Upwork searches in your browser at once.');
}
console.log('\nWorkflow: open searches -> pick a fresh job -> `npm run proposal` -> paste job -> submit on Upwork.');
