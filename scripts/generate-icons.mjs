import { readFile, writeFile } from 'node:fs/promises';
import { Resvg } from '@resvg/resvg-js';
const svg = await readFile(new URL('../public/favicon.svg', import.meta.url), 'utf8');
const png = new Resvg(svg, { fitTo: { mode: 'width', value: 180 } }).render().asPng();
await writeFile(new URL('../public/apple-touch-icon.png', import.meta.url), png);
