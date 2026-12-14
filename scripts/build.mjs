// Builds the profile banners and the "latest merged PRs" block from live GitHub data.
// Run: GITHUB_TOKEN=... node scripts/build.mjs   (the profile workflow runs it daily)
import { readFileSync, writeFileSync } from 'node:fs';

const USER = 'FrustratedBoy420';
// Upstream projects only: my own repos and team repos are not "open source contributions".
const OSS_OWNERS = ['holoviz', 'cytoscape', 'AOSSIE-Org', 'nodejs', 'zulip', 'plone', 'sunpy', 'expo', 'wagtail', 'oppia', 'openwisp', 'checkstyle'];
const token = process.env.GITHUB_TOKEN;
if (!token) throw new Error('GITHUB_TOKEN is not set');

async function gh(path, body) {
  const res = await fetch(`https://api.github.com${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { authorization: `Bearer ${token}`, 'user-agent': 'profile-readme-builder', accept: 'application/vnd.github+json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`${path} -> ${res.status} ${await res.text()}`);
  return res.json();
}

/* ---------- data ---------- */
const cal = (
  await gh('/graphql', {
    query: `query($u:String!){user(login:$u){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}}}`,
    variables: { u: USER },
  })
).data.user.contributionsCollection.contributionCalendar;
const days = cal.weeks.flatMap((w) => w.contributionDays);

const search = await gh(`/search/issues?q=${encodeURIComponent(`author:${USER} type:pr is:merged`)}&sort=updated&order=desc&per_page=100`);
const merged = search.items
  .map((i) => ({ repo: i.repository_url.split('/repos/')[1], title: i.title, url: i.html_url, date: (i.pull_request?.merged_at || i.closed_at || '').slice(0, 10) }))
  .filter((p) => OSS_OWNERS.includes(p.repo.split('/')[0]))
  .sort((a, b) => b.date.localeCompare(a.date));

/* ---------- banner ---------- */
const font = (f) => readFileSync(new URL(`../assets/${f}`, import.meta.url)).toString('base64');
const FONTS = `
@font-face{font-family:B;src:url(data:font/woff2;base64,${font('bric.woff2')}) format('woff2');font-weight:800}
@font-face{font-family:C;src:url(data:font/woff2;base64,${font('caveat.woff2')}) format('woff2');font-weight:600}
@font-face{font-family:I;src:url(data:font/woff2;base64,${font('inst.woff2')}) format('woff2');font-weight:500}`;

const THEMES = {
  light: { bg: '#f2f2ef', ink: '#161616', muted: '#5b5853', card: '#fcfcfa', tone: '#e3e3dd', green: '#17763f', hi: '#fbe17a', hiInk: '#161616', shadow: 'rgba(22,22,22,.14)' },
  dark: { bg: '#0d1117', ink: '#f2f2ef', muted: '#9aa4b2', card: '#161b22', tone: '#21262d', green: '#3fb950', hi: '#e3c341', hiInk: '#0d1117', shadow: 'rgba(0,0,0,.45)' },
};

function grid(t) {
  const S = 9;
  const start = new Date(days[0].date + 'T00:00:00Z').getUTCDay();
  let cells = '';
  days.forEach((d, i) => {
    const k = i + start;
    const col = Math.floor(k / 7);
    const row = k % 7;
    const n = d.contributionCount;
    const lvl = n === 0 ? 0 : n < 3 ? 1 : n < 6 ? 2 : n < 11 ? 3 : 4;
    const fill = lvl === 0 ? t.tone : t.green;
    const op = [1, 0.3, 0.55, 0.8, 1][lvl];
    cells += `<rect x="${col * S}" y="${row * S}" width="${S - 2}" height="${S - 2}" rx="1.5" fill="${fill}" fill-opacity="${op}" style="animation-delay:${(0.4 + col * 0.012).toFixed(3)}s"/>`;
  });
  return cells;
}

function banner(name) {
  const t = THEMES[name];
  const total = cal.totalContributions;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="380" viewBox="0 0 1200 380" role="img" aria-label="Mridul Jaiswal, Product Engineer Intern at FAS FAS LABS and open-source contributor">
<style>${FONTS}
.hand{font-family:C,'Segoe Print',cursive;font-weight:600}
.name{font-family:B,'Segoe UI',Arial,sans-serif;font-weight:800}
.txt{font-family:I,'Segoe UI',Arial,sans-serif;font-weight:500}
.u{stroke-dasharray:1;animation:draw 1.1s cubic-bezier(.16,1,.3,1) .5s backwards}
.cells rect{animation:in .4s ease backwards}
.rise{animation:rise .8s cubic-bezier(.16,1,.3,1) backwards}
@keyframes draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
@keyframes in{from{opacity:0}}
@keyframes rise{from{opacity:0;transform:translateY(14px)}}
@media (prefers-reduced-motion:reduce){.u,.cells rect,.rise{animation:none}}
</style>
<rect width="1200" height="380" rx="20" fill="${t.bg}"/>
<text x="64" y="86" class="hand" font-size="34" fill="${t.ink}" transform="rotate(-3 64 86)">hey, i’m</text>
<text x="58" y="190" class="name" font-size="112" letter-spacing="-5" fill="${t.ink}">Mridul Jaiswal</text>
<path class="u" pathLength="1" d="M64 216 C 220 204, 420 202, 600 208 S 740 216, 766 206" fill="none" stroke="${t.green}" stroke-width="10" stroke-linecap="round"/>
<g class="rise" style="animation-delay:.3s">
<text x="64" y="270" class="txt" font-size="28" fill="${t.ink}">Product Engineer Intern @ FAS FAS LABS</text>
<rect x="60" y="292" width="348" height="38" rx="6" fill="${t.hi}"/>
<text x="70" y="320" class="txt" font-size="26" fill="${t.hiInk}">Open-source contributor</text>
<text x="424" y="320" class="txt" font-size="24" fill="${t.muted}">· Backend &amp; Full-stack · VIT Bhopal 2028</text>
</g>
<g transform="translate(842 70) rotate(-2.5)">
<rect x="4" y="8" width="320" height="176" rx="10" fill="${t.shadow}"/>
<rect width="320" height="176" rx="10" fill="${t.card}"/>
<rect x="128" y="-12" width="70" height="22" fill="${t.tone}" fill-opacity=".85" transform="rotate(-4 163 0)"/>
<circle cx="300" cy="18" r="6" fill="${t.green}"/>
<g class="cells" transform="translate(16 30)">${grid(t)}</g>
<text x="18" y="124" class="txt" font-size="18" fill="${t.ink}">${total} contributions in the last year</text>
<text x="18" y="152" class="txt" font-size="18" fill="${t.green}">${merged.length} PRs merged upstream</text>
</g>
<text x="870" y="300" class="hand" font-size="30" fill="${t.green}" transform="rotate(-5 870 300)">${merged.length} merged, still counting</text>
<path class="u" pathLength="1" d="M1120 262 C 1150 240, 1140 214, 1118 206 M1110 216 L1118 205 L1131 212" fill="none" stroke="${t.green}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" style="animation-delay:1.2s"/>
</svg>`;
}

writeFileSync(new URL('../assets/banner-light.svg', import.meta.url), banner('light'));
writeFileSync(new URL('../assets/banner-dark.svg', import.meta.url), banner('dark'));

/* ---------- README block ---------- */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fmt = (d) => `${Number(d.slice(8, 10))} ${MONTHS[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}`;
const clean = (s) => {
  const x = s.replace(/^[a-z]+(\([^)]*\))?:\s*/i, '').replace(/\s*\(#\d+\)$/, '').replace(/\.$/, '').replace(/\|/g, '\\|');
  return x.charAt(0).toUpperCase() + x.slice(1);
};
const rows = merged
  .slice(0, 6)
  .map((p) => `| <img src="https://github.com/${p.repo.split('/')[0]}.png?size=40" width="16" height="16"/> [${p.repo}](https://github.com/${p.repo}) | [${clean(p.title)}](${p.url}) | ${fmt(p.date)} |`)
  .join('\n');
const block = `<!-- PRS:START -->\n| Project | Merged pull request | Date |\n| :-- | :-- | :-- |\n${rows}\n\n<sub>Updated daily by a GitHub Action · ${merged.length} merged upstream so far</sub>\n<!-- PRS:END -->`;

const readmeUrl = new URL('../README.md', import.meta.url);
const readme = readFileSync(readmeUrl, 'utf8');
writeFileSync(readmeUrl, readme.replace(/<!-- PRS:START -->[\s\S]*<!-- PRS:END -->/, block));
console.log(`contributions ${cal.totalContributions}, merged upstream ${merged.length}`);
