import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mergeDatasets } from '../src/converter.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');

const loadJson = (rel) => JSON.parse(readFileSync(resolve(root, rel), 'utf8'));

const merged = mergeDatasets(loadJson('data/mappings.json'), {
  auxTables: loadJson('data/aux-tables.json'),
  cclUnits: loadJson('data/ccl-units.json'),
  cclDecimals: loadJson('data/ccl-decimals.json')
});

const template = readFileSync(resolve(root, 'src/app.template.html'), 'utf8');
const datasetJson = JSON.stringify(merged);
const converterSrc = readFileSync(resolve(root, 'src/converter.js'), 'utf8').replace(
  /^export\s+(?=(function|class|const|let|var)\s)/gm,
  ''
);

const STANDALONE_THEME_CSS = `<style>
    :root {
      --background: #f8fafc;
      --content: #ffffff;
      --card: #ffffff;
      --sidebar: #f1f5f9;
      --border: #e2e8f0;
      --card-border: #e2e8f0;
      --foreground: #0f172a;
      --muted-foreground: #64748b;
      --placeholder: #94a3b8;
      --primary: #1d4ed8;
      --primary-foreground: #ffffff;
      --secondary: #f1f5f9;
      --secondary-foreground: #1e293b;
      --accent: #eff6ff;
      --link: #2563eb;
      --success: #15803d;
      --warning: #b45309;
      --error: #dc2626;
    }
    @media (prefers-color-scheme: dark) {
      :root {
        --background: #0f172a;
        --content: #1e293b;
        --card: #1e293b;
        --sidebar: #0f172a;
        --border: #334155;
        --card-border: #334155;
        --foreground: #f8fafc;
        --muted-foreground: #94a3b8;
        --placeholder: #64748b;
        --primary: #3b82f6;
        --primary-foreground: #ffffff;
        --secondary: #334155;
        --secondary-foreground: #f1f5f9;
        --accent: #1e3a5f;
        --link: #60a5fa;
        --success: #4ade80;
        --warning: #fbbf24;
        --error: #f87171;
      }
    }
  </style>`;

const standaloneHtml = template
  .replace(
    'https://www.gstatic.com/antigravity/web/dev/tailwindcss.min.js',
    'https://cdn.tailwindcss.com'
  )
  .replace('<!-- __STANDALONE_THEME_FALLBACK__ -->', STANDALONE_THEME_CSS)
  .replace('/* __DATASET_JSON__ */', datasetJson)
  .replace('/* __CONVERTER_ENGINE__ */', converterSrc);

writeFileSync(resolve(root, 'index.html'), standaloneHtml, 'utf8');

console.log(
  `Built v2.0 index.html (${standaloneHtml.length} chars, ${merged.entries.length} merged entries)`
);
