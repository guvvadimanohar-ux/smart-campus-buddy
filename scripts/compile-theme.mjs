import { readFile, writeFile } from 'node:fs/promises';
import { compile } from 'tailwindcss';
const source = await readFile(new URL('../app/theme.css',import.meta.url),'utf8');
const theme = await compile(source);
await writeFile(new URL('../app/theme.generated.css',import.meta.url),theme.build([]));
