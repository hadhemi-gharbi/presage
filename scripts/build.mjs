// Builds the site and the install files into dist/.
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { build } from 'esbuild';
import { strToU8, zipSync } from 'fflate';

const SITE = process.env.SITE_URL ?? 'https://presage.froisse.workers.dev';
const PREVIEW = process.argv.includes('--preview'); // the page alone, without downloads
const NAME = 'preview-consequences', MARKETPLACE = 'presage';
const folder = `plugins/${NAME}/skills/${NAME}`, out = PREVIEW ? 'preview' : 'dist';
const mtime = new Date('2026-01-01T12:00:00'); // fixed date: same content, same hash
const read = (f) => readFileSync(f, 'utf8'), json = (d) => JSON.stringify(d, null, 2) + '\n', sha256 = (d) => createHash('sha256').update(d).digest('hex');
const zip = (e) => zipSync(Object.fromEntries(e), { mtime });

const skill = readdirSync(folder, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => `${f.parentPath}/${f.name}`.replaceAll('\\', '/')).filter((p) => !p.includes('__pycache__')).sort().map((p) => [p.slice(folder.length + 1), readFileSync(p)]);
const inside = (d) => skill.map(([p, c]) => [`${d}/${p}`, c]);
const { name, version, description, author, license } = JSON.parse(read(`plugins/${NAME}/.claude-plugin/plugin.json`));

rmSync(out, { recursive: true, force: true }); mkdirSync(`${out}/.well-known/agent-skills`, { recursive: true });

// Claude app, and manual install: the skill folder at the root of the ZIP
writeFileSync(`${out}/${NAME}.zip`, zip(inside(NAME)));
// Claude Code: /plugin marketplace add <site>/marketplace.json
const plugin = zip([['.claude-plugin/plugin.json', strToU8(json({ name, version, description, author, license }))], ...inside(`skills/${NAME}`)]);
writeFileSync(`${out}/plugin.zip`, plugin);
writeFileSync(`${out}/marketplace.json`, json({ name: MARKETPLACE, description, owner: author, plugins: [{ name, version, description, author, source: { source: 'archive', url: `${SITE}/plugin.zip`, sha256: sha256(plugin) } }] }));
// Other agents: npx skills add <site>
const archive = zip(skill);
writeFileSync(`${out}/.well-known/agent-skills/${NAME}.zip`, archive);
writeFileSync(`${out}/.well-known/agent-skills/index.json`, json({ $schema: 'https://schemas.agentskills.io/discovery/0.2.0/schema.json', skills: [{ name, type: 'archive', description: read(`${folder}/SKILL.md`).match(/^description: (.+)$/m)[1], url: `/.well-known/agent-skills/${NAME}.zip`, digest: `sha256:${sha256(archive)}` }] }));

// The page
const t = (fr, en, b = 'p', c = '') => `<${b} ${c} data-fr="${fr}" data-en="${en}">${en}</${b}>`;
let n = 0;
const cmd = (x) => `<div class="cmd"><code id="c-${++n}">${x.replaceAll('&', '&amp;')}</code><button type="button" class="copy" data-copy="#c-${n}" data-fr="Copier" data-en="Copy">Copy</button></div>`;
const ZIP = PREVIEW
  ? t('Prends le ZIP', 'Get the ZIP', 'h3') + `<p><strong class="zip-name">${NAME}.zip</strong>${t('. Le bouton pour le télécharger arrive avec la mise en ligne du site.', '. The download button comes when the site goes live.', 'span')}</p>`
  : t('Télécharge le ZIP', 'Download the ZIP', 'h3') + `<a class="grab-zip" href="/${NAME}.zip" download data-fr="Télécharger le skill" data-en="Download the skill">Download the skill</a>`;
const CODE = PREVIEW
  ? `<li>${ZIP}</li><li>${t('Range-le dans tes skills', 'Put it with your skills', 'h3')}${t('Mac et Linux, dans un terminal', 'Mac and Linux, in a terminal', 'p', 'class="system"')}${cmd(`mkdir -p ~/.claude/skills && unzip ~/Downloads/${NAME}.zip -d ~/.claude/skills`)}${t('Windows, dans PowerShell', 'Windows, in PowerShell', 'p', 'class="system"')}${cmd(`Expand-Archive "$HOME\\Downloads\\${NAME}.zip" "$HOME\\.claude\\skills"`)}</li>`
  : `<li>${t('Ajoute la source', 'Add the source', 'h3')}${cmd(`/plugin marketplace add ${SITE}/marketplace.json`)}</li><li>${t('Installe le skill', 'Install the skill', 'h3')}${cmd(`/plugin install ${NAME}@${MARKETPLACE}`)}</li>`;
const COMMAND = PREVIEW ? `/${NAME}` : `/${NAME}:${NAME}`;
const js = (await build({ entryPoints: ['site/main.js'], bundle: true, minify: true, format: 'esm', target: 'es2022', charset: 'ascii', write: false, define: { COMMAND: JSON.stringify(COMMAND) } })).outputFiles[0].text.replaceAll('</script', '<\\/script');
const font = readFileSync('node_modules/@fontsource-variable/mona-sans/files/mona-sans-latin-wdth-normal.woff2').toString('base64');
writeFileSync(`${out}/index.html`, read('site/page.html').replace('__CSS__', () => read('site/style.css')).replace('__FONT__', font).replace('__ZIP__', () => ZIP).replace('__CODE__', () => CODE).replace('__JS__', () => js));
console.log(out, 'ok');
