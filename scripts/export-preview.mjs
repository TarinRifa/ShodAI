import { build } from 'esbuild';
import { readFile, writeFile, readdir } from 'node:fs/promises';
const result = await build({
  stdin: { contents: "import React from 'react'; import {createRoot} from 'react-dom/client'; import Home from './src/app/page'; createRoot(document.getElementById('root')).render(React.createElement(Home));", resolveDir: process.cwd(), loader: 'tsx' },
  bundle: true, write: false, minify: true, format: 'iife', platform: 'browser', jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
});
const cssDir='out/_next/static/css';
const css=(await Promise.all((await readdir(cssDir)).filter(f=>f.endsWith('.css')).map(f=>readFile(cssDir+'/'+f,'utf8')))).join('\n');
const script=result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
await writeFile('Retail360-preview.html',`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="description" content="Retail360 frontend prototype. Sample data and scripted AI only."><title>Retail360 — Interactive frontend preview</title><style>${css}</style></head><body><div id="root"></div><script>${script}</script></body></html>`);
console.log('Created Retail360-preview.html — open directly in your browser.');
