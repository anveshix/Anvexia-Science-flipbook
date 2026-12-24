// Landing pages + sitemap from SYLLABUS_2026_27.md (student chapters only). Run: node tools/seo/build.mjs [--check]
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { clip, runCommitted, siteUrl, slug } from './lib.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));
const repo = 'Anvexia-Science-flipbook';
const cfg = { repo, site: siteUrl(repo), siteName: 'Anvexia', credit: '© PP Developers © Paras Pranav · Science Review: Mrs. Deep Shikha', googleVerification: '' };

const chapters = [];
for (const block of readFileSync(root + 'SYLLABUS_2026_27.md', 'utf8').split(/^### /m).slice(1)) {
  const head = block.match(/^(IX|X) · (.+?) \(`[^`]+`\).*STUDENT/);
  if (!head) continue;
  chapters.push({
    cls: head[1],
    title: head[2],
    hi: block.match(/^\*([^*\n]+)\*/m)?.[1] ?? '',
    topics: [...block.matchAll(/^\| *[\d.]+ *\| *([^|]+?) *\| *([^|]+?) *\| *assessed *\|/gm)].map((m) => ({ text: m[1], hi: m[2] })),
  });
}
if (chapters.length < 20) throw new Error(`only ${chapters.length} chapters parsed from SYLLABUS_2026_27.md`);

const num = { IX: '9', X: '10' };
const home = { name: 'Anvexia', path: '' };
const hub = { name: 'Science chapters', path: 'learn/' };
const pathOf = (c) => `learn/class-${num[c.cls]}/${slug(c.title)}/`;
const pages = [
  {
    path: hub.path,
    title: 'CBSE Class 9 & 10 Science Chapters 2026-27 | Anvexia',
    description: 'Chapter and topic list for CBSE Class IX and X Science 2026-27, with 2D flipbooks, 3D models and experiments in Hindi and English.',
    h1: 'CBSE Class IX–X Science chapters (2026-27)',
    hi: 'विज्ञान के अध्याय',
    crumbs: [home],
    open: { href: '', label: 'Open Anvexia (अन्वेक्सिया खोलें)' },
    sections: ['IX', 'X'].map((cls) => ({
      heading: `Class ${cls}`,
      items: chapters.filter((c) => c.cls === cls).map((c) => ({ text: c.title, hi: c.hi, path: pathOf(c) })),
    })),
  },
];
for (const c of chapters) {
  const tail = ` | Class ${num[c.cls]} Science`;
  pages.push({
    path: pathOf(c),
    level: `Class ${c.cls}`,
    name: c.title,
    title: clip(c.title, 70 - tail.length) + tail,
    description: clip(`CBSE Class ${c.cls} Science: ${c.title}. ${c.topics.map((t) => t.text).join('; ') || 'Flipbook, 3D models and experiments'}.`),
    h1: `${c.title} (Class ${c.cls} Science)`,
    hi: c.hi,
    crumbs: [home, hub],
    open: { href: '', label: 'Study this chapter in Anvexia (यह अध्याय पढ़ें)' },
    sections: [{ heading: 'Topics (विषय)', items: c.topics }].filter((s) => s.items.length),
  });
}

runCommitted({
  root,
  cfg,
  pages,
  home: {
    file: 'index.html',
    page: {
      path: '',
      name: 'Anvexia',
      title: 'Anvexia: CBSE Class 9 & 10 Science Flipbook & 3D (Hindi–English)',
      description: 'Free CBSE Class IX and X Science: 2D flipbooks, 3D models and interactive experiments in Hindi and English, NCERT 2026-27.',
    },
  },
});
