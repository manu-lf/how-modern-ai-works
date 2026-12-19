// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Leapfrog Technology. Part of How Modern AI Works.
//
// pdfmeta.mjs - writes provenance metadata into the book PDF.
//
// Headless Chrome sets only the title. This adds a full document information
// dictionary (title, author, subject, keywords, creator, edition) and an XMP
// metadata packet (Dublin Core, rights, source URL and edition identifier) as
// a standard PDF incremental update, so the pages themselves are untouched.
//
//   import { writePdfMeta } from './pdfmeta.mjs'; writePdfMeta(file, meta)
import fs from 'node:fs';

const pdfStr = (s) => '(' + String(s).replace(/[\\()]/g, (c) => '\\' + c) + ')';
function textString(s) {
  s = String(s);
  if (/^[\x20-\x7e]*$/.test(s)) return pdfStr(s);
  let hex = 'FEFF';
  for (const ch of s) {
    const cp = ch.codePointAt(0);
    const units = cp > 0xffff ? [0xd800 + ((cp - 0x10000) >> 10), 0xdc00 + ((cp - 0x10000) & 0x3ff)] : [cp];
    for (const u of units) hex += u.toString(16).padStart(4, '0').toUpperCase();
  }
  return `<${hex}>`;
}
const xmlEsc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pdfDate = (d) => {
  const p = (n) => String(n).padStart(2, '0');
  return `D:${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}Z`;
};

export function writePdfMeta(file, m) {
  const buf = fs.readFileSync(file);
  const tail = buf.subarray(Math.max(0, buf.length - 4096)).toString('latin1');
  const size = +(tail.match(/\/Size (\d+)/g) || []).pop().split(' ')[1];
  const root = +(tail.match(/\/Root (\d+) 0 R/g) || []).pop().match(/\d+/)[0];
  const prev = +(tail.match(/startxref\s+(\d+)/g) || []).pop().match(/\d+/)[0];
  if (!size || !root || !prev) throw new Error('pdfmeta: could not read the PDF trailer');

  // The catalog, as written, so it can be rewritten with a /Metadata entry.
  const text = buf.toString('latin1');
  const at = text.lastIndexOf(`\n${root} 0 obj`);
  const body = text.slice(text.indexOf('obj', at) + 3, text.indexOf('endobj', at)).trim();
  if (!body.startsWith('<<') || !body.endsWith('>>')) throw new Error('pdfmeta: unexpected catalog');
  const catalog = body.slice(0, -2).replace(/\/Metadata \d+ 0 R\s*/, '') + `\n/Metadata ${size + 1} 0 R>>`;

  const now = new Date();
  const info = `<<\n/Title ${textString(m.title)}\n/Author ${textString(m.author)}\n/Subject ${textString(m.subject)}\n/Keywords ${textString(m.keywords.join(', '))}\n` +
    `/Creator ${textString(m.creator)}\n/Producer ${textString('Headless Chrome (Skia/PDF) with tools/pdfmeta.mjs')}\n/CreationDate ${textString(pdfDate(now))}\n/ModDate ${textString(pdfDate(now))}\n` +
    `/LF_Edition ${textString(m.edition)}\n/LF_Identifier ${textString(m.identifier)}\n/LF_Source ${textString(m.source)}\n/LF_License ${textString(m.license)}\n>>`;
  const iso = now.toISOString();
  const xmp = `<?xpacket begin="﻿" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/">
 <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
  <rdf:Description rdf:about=""
    xmlns:dc="http://purl.org/dc/elements/1.1/"
    xmlns:xmp="http://ns.adobe.com/xap/1.0/"
    xmlns:xmpRights="http://ns.adobe.com/xap/1.0/rights/"
    xmlns:pdf="http://ns.adobe.com/pdf/1.3/"
    xmlns:xmpMM="http://ns.adobe.com/xap/1.0/mm/">
   <dc:title><rdf:Alt><rdf:li xml:lang="x-default">${xmlEsc(m.title)}</rdf:li></rdf:Alt></dc:title>
   <dc:creator><rdf:Seq><rdf:li>${xmlEsc(m.author)}</rdf:li></rdf:Seq></dc:creator>
   <dc:publisher><rdf:Bag><rdf:li>${xmlEsc(m.publisher)}</rdf:li></rdf:Bag></dc:publisher>
   <dc:description><rdf:Alt><rdf:li xml:lang="x-default">${xmlEsc(m.subject)}</rdf:li></rdf:Alt></dc:description>
   <dc:rights><rdf:Alt><rdf:li xml:lang="x-default">${xmlEsc(m.rights)}</rdf:li></rdf:Alt></dc:rights>
   <dc:identifier>${xmlEsc(m.identifier)}</dc:identifier>
   <dc:source>${xmlEsc(m.source)}</dc:source>
   <dc:language><rdf:Bag><rdf:li>en</rdf:li></rdf:Bag></dc:language>
   <dc:subject><rdf:Bag>${m.keywords.map((k) => `<rdf:li>${xmlEsc(k)}</rdf:li>`).join('')}</rdf:Bag></dc:subject>
   <xmp:CreateDate>${iso}</xmp:CreateDate>
   <xmp:ModifyDate>${iso}</xmp:ModifyDate>
   <xmp:CreatorTool>${xmlEsc(m.creator)}</xmp:CreatorTool>
   <xmpRights:Marked>True</xmpRights:Marked>
   <xmpRights:WebStatement>${xmlEsc(m.licenseUrl)}</xmpRights:WebStatement>
   <xmpRights:UsageTerms><rdf:Alt><rdf:li xml:lang="x-default">${xmlEsc(m.license)}</rdf:li></rdf:Alt></xmpRights:UsageTerms>
   <pdf:Keywords>${xmlEsc(m.keywords.join(', '))}</pdf:Keywords>
   <xmpMM:DocumentID>${xmlEsc(m.identifier)}</xmpMM:DocumentID>
   <xmpMM:VersionID>${xmlEsc(m.edition)}</xmpMM:VersionID>
  </rdf:Description>
 </rdf:RDF>
</x:xmpmeta>
<?xpacket end="w"?>`;
  const xmpBytes = Buffer.from(xmp, 'utf8');

  const parts = [];
  let offset = buf.length;
  const offsets = {};
  const add = (num, chunk) => { offsets[num] = offset; const b = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, 'latin1'); parts.push(b); offset += b.length; };
  parts.push(Buffer.from('\n', 'latin1')); offset += 1;
  add(root, `${root} 0 obj\n${catalog}\nendobj\n`);
  add(size, `${size} 0 obj\n${info}\nendobj\n`);
  add(size + 1, Buffer.concat([Buffer.from(`${size + 1} 0 obj\n<</Type /Metadata /Subtype /XML /Length ${xmpBytes.length}>>\nstream\n`, 'latin1'), xmpBytes, Buffer.from('\nendstream\nendobj\n', 'latin1')]));
  const xrefAt = offset;
  const line = (n) => `${String(offsets[n]).padStart(10, '0')} 00000 n \n`;
  const xref = `xref\n${root} 1\n${line(root)}${size} 2\n${line(size)}${line(size + 1)}trailer\n<</Size ${size + 2}\n/Root ${root} 0 R\n/Info ${size} 0 R\n/Prev ${prev}>>\nstartxref\n${xrefAt}\n%%EOF\n`;
  parts.push(Buffer.from(xref, 'latin1'));
  fs.writeFileSync(file, Buffer.concat([buf, ...parts]));
}
