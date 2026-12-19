#!/usr/bin/env node
/*
 * Génère le logigramme de l'algorithme de recherche et les vignettes de la documentation.
 *
 * Usage : node doc/diagram/build.js
 * Prérequis : Node.js et Microsoft Edge ou Google Chrome (rendu headless). Variable BROWSER pour forcer un exécutable.
 *
 * Produit dans doc/img :
 *   - sas-algorithme-recherche.svg / .png  (diagramme complet)
 *   - sas-algorithme-recherche.drawio      (source éditable dans draw.io / diagrams.net)
 *   - step-*.png                           (vignettes avec loupe, cf. MODEL.crops)
 */
'use strict';

const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');

const MODEL = require('./model.js');

const ROOT = __dirname;
const IMG_DIR = path.resolve(ROOT, '..', 'img');
const RENDER_URL = pathToFileURL(path.join(ROOT, 'render.html')).href;
const BASENAME = 'sas-algorithme-recherche';

function findBrowser() {
  const candidates = [
    process.env.BROWSER,
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].filter(Boolean);
  const found = candidates.find((c) => fs.existsSync(c));
  if (!found) throw new Error('Aucun navigateur Chromium trouvé (définir la variable BROWSER).');
  return found;
}

const BROWSER = findBrowser();
const PROFILE = fs.mkdtempSync(path.join(os.tmpdir(), 'sas-diagram-'));

function browser(args) {
  return execFileSync(BROWSER, [
    '--headless=new',
    '--disable-gpu',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    '--no-first-run',
    `--user-data-dir=${PROFILE}`,
    '--virtual-time-budget=3000',
    ...args,
  ], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
}

function screenshot(hash, width, height, out) {
  browser([`--window-size=${width},${height}`, `--screenshot=${out}`, `${RENDER_URL}#${hash}`]);
  if (!fs.existsSync(out)) throw new Error(`Capture non produite : ${out}`);
  console.log(`  ${path.relative(process.cwd(), out)}`);
}

/**
 * Cadre d'affichage du SVG intégré au README : le diagramme complet défile verticalement
 * dans une zone de hauteur limitée (le PNG lié donne la vue complète).
 */
const README_FRAME = { width: MODEL.width, height: 600 };

function buildSvg() {
  const dom = browser(['--dump-dom', `${RENDER_URL}#full`]);
  // Correspondance non gourmande : le script de rendu contient lui aussi la chaîne "</svg>"
  const match = dom.match(/<svg[\s\S]*?<\/svg>/);
  if (!match) throw new Error('SVG introuvable dans le DOM rendu.');
  const { width, height } = README_FRAME;
  const framed = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
    `  <foreignObject width="100%" height="100%">`,
    '    <div xmlns="http://www.w3.org/1999/xhtml">',
    `      <style>.scrollable { overflow-y: scroll; max-height: ${height}px; } .scrollable > svg { display: block; width: 100%; height: auto; }</style>`,
    `      <div class="scrollable">${match[0]}</div>`,
    '    </div>',
    '  </foreignObject>',
    '</svg>',
    '',
  ].join('\n');
  const out = path.join(IMG_DIR, `${BASENAME}.svg`);
  fs.writeFileSync(out, framed, 'utf8');
  console.log(`  ${path.relative(process.cwd(), out)}`);
}

function buildDrawio() {
  const xml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const styles = {
    start: 'rounded=1;whiteSpace=wrap;html=1;',
    end: 'rounded=1;whiteSpace=wrap;html=1;',
    box: 'rounded=0;whiteSpace=wrap;html=1;',
    note: 'rounded=0;whiteSpace=wrap;html=1;dashed=1;fillColor=#fafafa;',
    dia: 'rhombus;whiteSpace=wrap;html=1;',
    small: 'rhombus;whiteSpace=wrap;html=1;',
  };
  const cells = ['<mxCell id="0"/>', '<mxCell id="1" parent="0"/>'];
  for (const n of MODEL.nodes) {
    const value = xml(n.text.replace(/\[\[|\]\]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\n/g, '<br>'));
    cells.push(`<mxCell id="${n.id}" value="${value}" style="${styles[n.type]}fontSize=12;" vertex="1" parent="1"><mxGeometry x="${n.x - n.w / 2}" y="${n.y - n.h / 2}" width="${n.w}" height="${n.h}" as="geometry"/></mxCell>`);
  }
  MODEL.edges.forEach((e, i) => {
    const [first, ...rest] = e.pts;
    const last = rest.pop();
    const style = `edgeStyle=none;html=1;rounded=0;endArrow=${e.arrow === false ? 'none' : 'classic'};${e.dashed ? 'dashed=1;' : ''}`;
    const points = rest.length ? `<Array as="points">${rest.map(([x, y]) => `<mxPoint x="${x}" y="${y}"/>`).join('')}</Array>` : '';
    cells.push(`<mxCell id="e${i}" style="${style}" edge="1" parent="1"><mxGeometry relative="1" as="geometry"><mxPoint x="${first[0]}" y="${first[1]}" as="sourcePoint"/><mxPoint x="${last[0]}" y="${last[1]}" as="targetPoint"/>${points}</mxGeometry></mxCell>`);
  });
  const doc = `<mxfile host="build.js"><diagram name="Algorithme de recherche SAS" id="sas-search"><mxGraphModel dx="1220" dy="4520" grid="1" gridSize="10" page="0"><root>${cells.join('')}</root></mxGraphModel></diagram></mxfile>\n`;
  const out = path.join(IMG_DIR, `${BASENAME}.drawio`);
  fs.writeFileSync(out, doc, 'utf8');
  console.log(`  ${path.relative(process.cwd(), out)}`);
}

try {
  console.log(`Navigateur : ${BROWSER}`);
  console.log('Diagramme :');
  buildSvg();
  screenshot('full', MODEL.width, MODEL.height, path.join(IMG_DIR, `${BASENAME}.png`));
  buildDrawio();
  console.log('Vignettes :');
  for (const c of MODEL.crops) {
    screenshot(`crop=${c.name}`, c.w, c.h, path.join(IMG_DIR, `${c.name}.png`));
  }
} finally {
  fs.rmSync(PROFILE, { recursive: true, force: true });
}
