import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const file = resolve('dist/index.html');
let html = await readFile(file, 'utf8');

html = html.replace('<html lang="en">', '<html lang="tr">');

if (!html.includes('id="saha-theme"')) {
  const head = `
    <meta name="theme-color" content="#F4F6F8" media="(prefers-color-scheme: light)" />
    <meta name="theme-color" content="#0B1220" media="(prefers-color-scheme: dark)" />
    <style id="saha-theme">
      html, body { background-color: #F4F6F8; }
      body { overscroll-behavior: none; }
      @media (prefers-color-scheme: dark) {
        html, body { background-color: #0B1220; }
      }
    </style>
`;
  html = html.replace('</head>', `${head}</head>`);
}

await writeFile(file, html);
console.log('Patched dist/index.html for theme background and lang="tr".');
