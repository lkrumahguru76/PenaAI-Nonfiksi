/* ----------------------------------------------------------------------
       5. MULTI-FORMAT EXPORTER (.DOC, PRINT/PDF, .MD, .TXT, PROPOSAL .DOC)
       ---------------------------------------------------------------------- */
    const PENAAI_EXPORT = {
        downloadBlob(content, filename, mimeType) {
            const blob = new Blob([content], { type: mimeType });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            setTimeout(() => URL.revokeObjectURL(url), 1500);
        },

        ensureFinalOrder(project) {
            const available = [];
            // Front Matter
            for (const def of PENAAI_CONSTANTS.FRONT_MATTER_DEFS) {
                const sec = project.frontMatter[def.key];
                if (sec && (sec.content || sec.htmlOverride)) {
                    available.push({ key: `fm:${def.key}`, type: 'frontMatter', subKey: def.key, title: sec.title || def.title, included: true });
                }
            }
            // Chapters
            const chaps = project.chapters.filter(c => c && (c.content || c.htmlOverride))
                .sort((a, b) => (a.number || 0) - (b.number || 0));
            for (const ch of chaps) {
                available.push({
                    key: `ch:${ch.number}`,
                    type: 'chapter',
                    number: ch.number,
                    title: ch.title || `Bab ${ch.number}`,
                    included: true
                });
            }
            // Custom Sections
            for (const cs of (project.customSections || [])) {
                available.push({ key: `cu:${cs.id}`, type: 'custom', id: cs.id, title: cs.title || 'Bagian Tambahan', included: true });
            }
            // Back Matter
            for (const def of PENAAI_CONSTANTS.BACK_MATTER_DEFS) {
                const sec = project.backMatter[def.key];
                if (sec && (sec.content || sec.htmlOverride)) {
                    available.push({ key: `bm:${def.key}`, type: 'backMatter', subKey: def.key, title: sec.title || def.title, included: def.key !== 'blurb' });
                }
            }

            // Merge with existing custom ordering & included flags
            const ordered = [];
            for (const prev of (project.finalOrder || [])) {
                const match = available.find(a => a.key === prev.key);
                if (match) {
                    ordered.push(Object.assign({}, match, { included: prev.included !== false }));
                }
            }
            for (const item of available) {
                if (!ordered.some(o => o.key === item.key)) {
                    ordered.push(item);
                }
            }
            project.finalOrder = ordered;
            return ordered;
        },

        resolveSectionObject(project, orderItem) {
            if (!orderItem) return null;
            if (orderItem.type === 'frontMatter') return project.frontMatter[orderItem.subKey] || null;
            if (orderItem.type === 'backMatter') return project.backMatter[orderItem.subKey] || null;
            if (orderItem.type === 'chapter') return project.chapters.find(c => c && c.number === orderItem.number) || null;
            if (orderItem.type === 'custom') return (project.customSections || []).find(c => c.id === orderItem.id) || null;
            return null;
        },

        getPageDims(paperSize) {
            if (paperSize === 'A5') {
                return {
                    cssSize: '14.8cm 21cm',
                    wordSize: '14.8cm 21.0cm',
                    margin: '1.8cm 1.6cm 1.8cm 2cm',
                    headerMargin: '0.9cm',
                    footerMargin: '0.9cm',
                    baseFontPt: 10.5,
                    h1Pt: 16,
                    h2Pt: 12.5,
                    h3Pt: 11,
                    titlePt: 22,
                    subPt: 12,
                    authorPt: 12.5,
                    titleSpacerTopPt: 65,
                    copyrightTopPt: 95,
                    previewMaxWidth: '14.8cm',
                    label: 'A5 (14,8 × 21 cm — Standar Populer)'
                };
            }
            if (paperSize === 'UNESCO') {
                return {
                    cssSize: '15.5cm 23cm',
                    wordSize: '15.5cm 23.0cm',
                    margin: '2cm 1.8cm 2cm 2.2cm',
                    headerMargin: '1cm',
                    footerMargin: '1cm',
                    baseFontPt: 10.5,
                    h1Pt: 16.5,
                    h2Pt: 13,
                    h3Pt: 11,
                    titlePt: 23,
                    subPt: 12.5,
                    authorPt: 13,
                    titleSpacerTopPt: 85,
                    copyrightTopPt: 130,
                    previewMaxWidth: '15.5cm',
                    label: 'UNESCO (15,5 × 23 cm — Standar Nonfiksi)'
                };
            }
            return {
                cssSize: '21cm 29.7cm',
                wordSize: '21.0cm 29.7cm',
                margin: '2.54cm 2.54cm 2.54cm 2.54cm',
                headerMargin: '1.25cm',
                footerMargin: '1.25cm',
                baseFontPt: 11,
                h1Pt: 17,
                h2Pt: 13.5,
                h3Pt: 11.5,
                titlePt: 26,
                subPt: 13.5,
                authorPt: 14,
                titleSpacerTopPt: 130,
                copyrightTopPt: 210,
                previewMaxWidth: '21cm',
                label: 'A4 (21 × 29,7 cm — Draf Redaksi)'
            };
        },

        convertCheckboxesForWord(html) {
            return String(html || '')
                .replace(/<input[^>]*type="checkbox"[^>]*checked[^>]*>/gi, '&#9745; ')
                .replace(/<input[^>]*type="checkbox"[^>]*>/gi, '&#9744; ');
        },

        cleanExportHtml(html) {
            return String(html || '')
                .replace(/<p[^>]*>\s*(?:&nbsp;|&#160;|<br\s*\/?>|\s)*<\/p>/gi, '')
                .replace(/(?:<br\s*\/?>\s*){2,}/gi, '<br />')
                .replace(/^\s*(?:<hr\s*\/?>\s*)+/i, '')
                .replace(/(?:<hr\s*\/?>\s*)+\s*$/i, '')
                .trim();
        },

        prepareWordSectionHtml(secHtml, font, dims, linePct) {
            const cleaned = this.convertCheckboxesForWord(this.cleanExportHtml(secHtml));
            try {
                const parser = new DOMParser();
                const doc = parser.parseFromString(`<div>${cleaned}</div>`, 'text/html');
                const root = doc.body.firstElementChild;
                if (!root) return cleaned;

                const tblFontPt = Math.max(8.5, dims.baseFontPt - 1.5);

                // 1. Remove empty paragraphs & stray leading/trailing <hr>
                Array.from(root.querySelectorAll('p')).forEach(p => {
                    const txt = (p.textContent || '').replace(/\u00a0/g, '').trim();
                    if (!txt && !p.querySelector('img, table')) {
                        p.remove();
                    }
                });
                while (root.firstElementChild && root.firstElementChild.tagName.toLowerCase() === 'hr') {
                    root.firstElementChild.remove();
                }
                while (root.lastElementChild && root.lastElementChild.tagName.toLowerCase() === 'hr') {
                    root.lastElementChild.remove();
                }

                // 2. Style real content tables FIRST (before converting callouts/blockquotes to wrapper tables)
                Array.from(root.querySelectorAll('table')).forEach(tbl => {
                    tbl.setAttribute('border', '1');
                    tbl.setAttribute('cellspacing', '0');
                    tbl.setAttribute('cellpadding', '4');
                    tbl.setAttribute('width', '100%');
                    tbl.setAttribute('style', `border-collapse:collapse; width:100%; table-layout:fixed; margin:8pt 0; font-family:'${font}', Georgia, serif; font-size:${tblFontPt}pt; line-height:135%; border:0.5pt solid #cbd5e1; word-wrap:break-word;`);
                    Array.from(tbl.querySelectorAll('tr')).forEach(tr => {
                        tr.setAttribute('style', 'page-break-inside:avoid;');
                    });
                    Array.from(tbl.querySelectorAll('th, td')).forEach(cell => {
                        const isTh = cell.tagName.toLowerCase() === 'th';
                        const align = cell.getAttribute('align') || (cell.style && cell.style.textAlign) || 'left';
                        cell.setAttribute('style', `${isTh ? 'background:#f1f5f9; font-weight:bold; color:#0f172a;' : ''} border:0.5pt solid #cbd5e1; padding:4pt 5pt; text-align:${align}; vertical-align:top; word-wrap:break-word; font-size:${tblFontPt}pt; line-height:135%;`);
                        Array.from(cell.querySelectorAll('p')).forEach((p, idx, arr) => {
                            p.setAttribute('style', `margin:0 0 ${idx === arr.length - 1 ? 0 : 4}pt 0; text-align:${align}; line-height:135%;`);
                        });
                    });
                });

                // 3. Convert callout boxes & blockquotes to single-cell borderless tables so MS Word never splits or clips them
                const wrapBoxAsTable = (el, borderColor, bgColor, textColor, isItalic) => {
                    const tbl = doc.createElement('table');
                    tbl.setAttribute('border', '0');
                    tbl.setAttribute('cellspacing', '0');
                    tbl.setAttribute('cellpadding', '0');
                    tbl.setAttribute('width', '100%');
                    tbl.setAttribute('style', 'border-collapse:collapse; width:100%; margin:8pt 0; border:none;');
                    const tr = doc.createElement('tr');
                    tr.setAttribute('style', 'page-break-inside:avoid;');
                    const td = doc.createElement('td');
                    td.setAttribute('style', `border:none; border-left:3pt solid ${borderColor}; background:${bgColor}; color:${textColor}; padding:6pt 10pt; font-family:'${font}', Georgia, serif; font-size:${dims.baseFontPt}pt; line-height:${linePct}%; ${isItalic ? 'font-style:italic;' : ''} word-wrap:break-word;`);
                    td.innerHTML = el.innerHTML;
                    Array.from(td.querySelectorAll('p')).forEach((p, idx, arr) => {
                        p.setAttribute('style', `margin:0 0 ${idx === arr.length - 1 ? 0 : 5}pt 0; text-align:left; line-height:${linePct}%;`);
                    });
                    tr.appendChild(td);
                    tbl.appendChild(tr);
                    el.parentNode.replaceChild(tbl, el);
                };

                Array.from(root.querySelectorAll('div.callout-box')).forEach(el => {
                    if (el.classList.contains('callout-case')) {
                        wrapBoxAsTable(el, '#059669', '#ecfdf5', '#064e3b', false);
                    } else if (el.classList.contains('callout-warning')) {
                        wrapBoxAsTable(el, '#d97706', '#fffbeb', '#78350f', false);
                    } else {
                        wrapBoxAsTable(el, '#2563eb', '#eff6ff', '#1e3a8a', false);
                    }
                });
                Array.from(root.querySelectorAll('blockquote')).forEach(el => {
                    wrapBoxAsTable(el, '#3b82f6', '#f8fafc', '#334155', true);
                });

                // 4. Inline styles for headings (prevent orphaned headings at bottom of Word pages)
                Array.from(root.querySelectorAll('h1')).forEach(h => {
                    h.setAttribute('style', `font-family:'${font}', Georgia, serif; font-size:${dims.h1Pt}pt; font-weight:bold; color:#0f172a; margin:0 0 11pt 0; line-height:125%; border-bottom:0.75pt solid #cbd5e1; padding-bottom:4pt; page-break-after:avoid; mso-pagination:widow-orphan lines-together;`);
                });
                Array.from(root.querySelectorAll('h2')).forEach(h => {
                    h.setAttribute('style', `font-family:'${font}', Georgia, serif; font-size:${dims.h2Pt}pt; font-weight:bold; color:#1e293b; margin:13pt 0 6pt 0; line-height:130%; page-break-after:avoid; mso-pagination:widow-orphan lines-together;`);
                });
                Array.from(root.querySelectorAll('h3')).forEach(h => {
                    h.setAttribute('style', `font-family:'${font}', Georgia, serif; font-size:${dims.h3Pt}pt; font-weight:bold; font-style:italic; color:#334155; margin:10pt 0 4pt 0; line-height:130%; page-break-after:avoid; mso-pagination:widow-orphan lines-together;`);
                });
                Array.from(root.querySelectorAll('h4')).forEach(h => {
                    h.setAttribute('style', `font-family:'${font}', Georgia, serif; font-size:${dims.baseFontPt}pt; font-weight:bold; color:#334155; margin:8pt 0 3pt 0; line-height:130%; page-break-after:avoid; mso-pagination:widow-orphan lines-together;`);
                });

                // 5. Compact, Word-safe paragraphs, lists, badges & rules
                Array.from(root.querySelectorAll('p')).forEach(p => {
                    if (!p.closest('table')) {
                        p.setAttribute('style', `font-family:'${font}', Georgia, serif; font-size:${dims.baseFontPt}pt; line-height:${linePct}%; margin:0 0 7pt 0; text-align:justify; mso-pagination:widow-orphan;`);
                    }
                });
                Array.from(root.querySelectorAll('ul, ol')).forEach(list => {
                    list.setAttribute('style', `margin:0 0 8pt 0; padding-left:18pt; font-family:'${font}', Georgia, serif; font-size:${dims.baseFontPt}pt; line-height:${linePct}%;`);
                });
                Array.from(root.querySelectorAll('li')).forEach(li => {
                    li.setAttribute('style', `margin:0 0 3pt 0; text-align:justify; line-height:${linePct}%; mso-pagination:widow-orphan;`);
                    Array.from(li.querySelectorAll('p')).forEach(p => {
                        p.setAttribute('style', `margin:0 0 3pt 0; text-align:justify; line-height:${linePct}%;`);
                    });
                });
                Array.from(root.querySelectorAll('span.verify-badge')).forEach(sp => {
                    sp.removeAttribute('class');
                    sp.setAttribute('style', 'background:#fef3c7; color:#92400e; font-weight:bold; font-size:8.5pt;');
                });
                Array.from(root.querySelectorAll('hr')).forEach(hr => {
                    hr.setAttribute('style', 'border:none; border-top:0.5pt solid #cbd5e1; height:1pt; margin:10pt 0;');
                });

                return root.innerHTML;
            } catch (e) {
                return cleaned;
            }
        },

        buildWordDoc(project) {
            const bd = project.bookData || {};
            const prefs = project.exportPrefs || {};
            const dims = this.getPageDims(prefs.paperSize || 'A5');
            const font = prefs.fontFamily || 'Times New Roman';
            const lineH = parseFloat(prefs.lineSpacing || '1.5') || 1.5;
            const linePct = Math.round(lineH * 100);
            const headerLabel = prefs.headerText || bd.judul || 'Naskah Buku';
            const safeJudul = PENAAI_UTILS.escapeHtml(bd.judul || 'Naskah Buku');
            const safeSub = PENAAI_UTILS.escapeHtml(bd.subjudul || '');
            const safePenulis = PENAAI_UTILS.escapeHtml(bd.penulis || 'Penulis');
            const safePenerbit = PENAAI_UTILS.escapeHtml(bd.penerbit || 'Draf Naskah (PenaAI 76)');
            const safeKota = PENAAI_UTILS.escapeHtml(bd.kotaTerbit || '');
            const safeTahun = PENAAI_UTILS.escapeHtml(bd.tahunTerbit || String(new Date().getFullYear()));
            const safeIsbn = PENAAI_UTILS.escapeHtml(bd.isbn || '-');

            const ordered = this.ensureFinalOrder(project).filter(i => i.included);
            if (!ordered.length) throw new Error('Belum ada bagian naskah yang dipilih untuk diekspor.');

            // Build clean top-level pages array so there is ALWAYS exactly 1 page break between pages (no blank/cut pages)
            const pages = [];

            if (prefs.includeTitlePage) {
                pages.push(`
                    <div style="text-align:center; padding-top:${dims.titleSpacerTopPt}pt;">
                        <p style="text-align:center; font-size:9.5pt; letter-spacing:2pt; color:#64748b; text-transform:uppercase; margin:0 0 22pt 0; line-height:130%;">${PENAAI_UTILS.escapeHtml(bd.kategori || 'NONFIKSI')}</p>
                        <p style="text-align:center; font-size:${dims.titlePt}pt; font-weight:bold; color:#0f172a; margin:0 0 10pt 0; line-height:125%;">${safeJudul.toUpperCase()}</p>
                        ${safeSub ? `<p style="text-align:center; font-size:${dims.subPt}pt; font-style:italic; color:#334155; margin:0 0 42pt 0; line-height:135%;">${safeSub}</p>` : '<p style="text-align:center; margin:0 0 42pt 0;">&nbsp;</p>'}
                        <p style="text-align:center; font-size:${dims.authorPt}pt; font-weight:bold; color:#1e293b; margin:0 0 42pt 0; line-height:130%;">${safePenulis}</p>
                        <p style="text-align:center; font-size:9.5pt; color:#64748b; margin:0; line-height:140%;">${safePenerbit}<br />${safeKota}${safeKota ? ', ' : ''}${safeTahun}</p>
                    </div>`);
            }

            if (prefs.includeCopyrightPage) {
                pages.push(`
                    <div style="padding-top:${dims.copyrightTopPt}pt; font-size:9pt; color:#334155; line-height:140%;">
                        <p style="font-weight:bold; font-size:10.5pt; color:#0f172a; margin:0 0 4pt 0; text-align:left; line-height:135%;">${safeJudul}</p>
                        ${safeSub ? `<p style="font-style:italic; margin:0 0 10pt 0; text-align:left; line-height:135%;">${safeSub}</p>` : ''}
                        <p style="margin:0 0 8pt 0; text-align:left; line-height:140%;">Hak Cipta &copy; ${safeTahun} oleh ${safePenulis}<br />
                        Hak cipta dilindungi undang-undang. Dilarang memperbanyak sebagian atau seluruh isi buku ini tanpa izin tertulis dari penulis/penerbit.</p>
                        <p style="margin:0 0 8pt 0; text-align:left; line-height:140%;">
                            <strong>Penerbit:</strong> ${safePenerbit}<br />
                            <strong>Kota / Tahun:</strong> ${safeKota || '-'}, ${safeTahun}<br />
                            <strong>ISBN:</strong> ${safeIsbn}<br />
                            <strong>Kategori:</strong> ${PENAAI_UTILS.escapeHtml(bd.kategori || 'Nonfiksi')}
                        </p>
                        <p style="margin:0; font-size:8.5pt; color:#64748b; text-align:left; line-height:135%;"><em>Disusun dengan bantuan studio naskah PenaAI 76. Seluruh fakta, kutipan, dan rujukan akhir menjadi tanggung jawab verifikasi penulis sebelum naik cetak.</em></p>
                    </div>`);
            }

            if (prefs.includeToc) {
                const tocRows = ordered.map(item =>
                    `<tr style="page-break-inside:avoid;"><td style="border:none; border-bottom:0.5pt dotted #cbd5e1; padding:3.5pt 0; font-family:'${font}', Georgia, serif; font-size:${dims.baseFontPt}pt; line-height:135%; color:#1f2937;">${PENAAI_UTILS.escapeHtml(item.title)}</td></tr>`
                ).join('');
                pages.push(`
                    <div>
                        <p style="font-size:${dims.h1Pt}pt; font-weight:bold; text-align:center; color:#0f172a; margin:0 0 14pt 0; line-height:125%; border-bottom:0.75pt solid #cbd5e1; padding-bottom:5pt;">DAFTAR ISI</p>
                        <table border="0" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse; width:100%; border:none;">
                            ${tocRows}
                        </table>
                    </div>`);
            }

            ordered.forEach(item => {
                const sec = this.resolveSectionObject(project, item);
                if (!sec) return;
                const rawHtml = PENAAI_UTILS.getSectionHtml(sec, {
                    highlightVerify: !prefs.stripVerifyTags,
                    stripVerify: !!prefs.stripVerifyTags
                });
                const wordSecHtml = this.prepareWordSectionHtml(rawHtml, font, dims, linePct);
                if (wordSecHtml) {
                    pages.push(wordSecHtml);
                }
            });

            // Single clean Word-native page break between pages (never doubled, never trailing)
            const wordPageBreak = '<br clear="all" style="page-break-before:always; mso-special-character:line-break;" />';
            const combinedBodyHtml = pages.join('\n' + wordPageBreak + '\n');

            // Hide Word header/footer stories in off-screen table so Word never creates phantom trailing pages
            const headerFooterXml = prefs.includePageNumbers ? `
<table id="hrdftrtbl" border="0" cellspacing="0" cellpadding="0" style="margin:0in 0in 0in 900in; width:1px; height:1px; overflow:hidden; border:none;">
    <tr>
        <td style="border:none; padding:0;">
            <div style="mso-element:header" id="h1">
                <p class="MsoHeader" style="margin:0; font-size:8.5pt; color:#64748b; text-align:right; font-family:'${font}', Georgia, serif; border-bottom:0.5pt solid #e2e8f0; padding-bottom:2pt; line-height:120%;">${PENAAI_UTILS.escapeHtml(headerLabel)}</p>
            </div>
        </td>
        <td style="border:none; padding:0;">
            <div style="mso-element:footer" id="f1">
                <p class="MsoFooter" style="margin:0; font-size:8.5pt; color:#64748b; text-align:center; font-family:'${font}', Georgia, serif; line-height:120%;"><!--[if supportFields]><span style='mso-element:field-begin'></span> PAGE <span style='mso-element:field-separator'></span><![endif]-->1<!--[if supportFields]><span style='mso-element:field-end'></span><![endif]--></p>
            </div>
        </td>
        ${prefs.includeTitlePage ? `
        <td style="border:none; padding:0;">
            <div style="mso-element:header" id="fh1"><p class="MsoHeader" style="margin:0; font-size:1pt;">&nbsp;</p></div>
        </td>
        <td style="border:none; padding:0;">
            <div style="mso-element:footer" id="ff1"><p class="MsoFooter" style="margin:0; font-size:1pt;">&nbsp;</p></div>
        </td>` : ''}
    </tr>
</table>` : '';

            const fullHtml = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8">
<title>${safeJudul}</title>
<!--[if gte mso 9]>
<xml>
 <w:WordDocument>
  <w:View>Print</w:View>
  <w:Zoom>100</w:Zoom>
  <w:DoNotOptimizeForBrowser/>
  <w:DoNotOrganizeInFolder/>
 </w:WordDocument>
</xml>
<![endif]-->
<style>
    @page {
        size: ${dims.wordSize};
        margin: ${dims.margin};
        mso-page-orientation: portrait;
    }
    @page WordSection1 {
        size: ${dims.wordSize};
        margin: ${dims.margin};
        mso-header-margin: ${dims.headerMargin};
        mso-footer-margin: ${dims.footerMargin};
        ${prefs.includePageNumbers ? `mso-header: h1; mso-footer: f1;${prefs.includeTitlePage ? ' mso-first-header: fh1; mso-first-footer: ff1; mso-title-page: yes;' : ''}` : ''}
    }
    div.WordSection1 { page: WordSection1; }
    body {
        font-family: '${font}', Georgia, serif;
        font-size: ${dims.baseFontPt}pt;
        line-height: ${linePct}%;
        color: #1f2937;
        margin: 0;
        padding: 0;
    }
    p.MsoNormal, li.MsoNormal, div.MsoNormal {
        font-family: '${font}', Georgia, serif;
        font-size: ${dims.baseFontPt}pt;
        line-height: ${linePct}%;
        margin: 0 0 7pt 0;
        text-align: justify;
        mso-pagination: widow-orphan;
    }
    p.MsoHeader, p.MsoFooter {
        margin: 0;
        font-size: 8.5pt;
        color: #64748b;
    }
    h1 {
        font-family: '${font}', Georgia, serif;
        font-size: ${dims.h1Pt}pt;
        font-weight: bold;
        color: #0f172a;
        margin: 0 0 11pt 0;
        line-height: 125%;
        border-bottom: 0.75pt solid #cbd5e1;
        padding-bottom: 4pt;
        page-break-after: avoid;
        mso-pagination: widow-orphan lines-together;
    }
    h2 {
        font-family: '${font}', Georgia, serif;
        font-size: ${dims.h2Pt}pt;
        font-weight: bold;
        color: #1e293b;
        margin: 13pt 0 6pt 0;
        line-height: 130%;
        page-break-after: avoid;
        mso-pagination: widow-orphan lines-together;
    }
    h3 {
        font-family: '${font}', Georgia, serif;
        font-size: ${dims.h3Pt}pt;
        font-weight: bold;
        font-style: italic;
        color: #334155;
        margin: 10pt 0 4pt 0;
        line-height: 130%;
        page-break-after: avoid;
        mso-pagination: widow-orphan lines-together;
    }
    p {
        margin: 0 0 7pt 0;
        text-align: justify;
        line-height: ${linePct}%;
        mso-pagination: widow-orphan;
    }
    ul, ol {
        margin: 0 0 8pt 0;
        padding-left: 18pt;
    }
    li {
        margin: 0 0 3pt 0;
        text-align: justify;
        line-height: ${linePct}%;
        mso-pagination: widow-orphan;
    }
    tr { page-break-inside: avoid; }
    th { background-color: #f1f5f9; font-weight: bold; }
</style>
</head>
<body>
<div class="WordSection1">
${combinedBodyHtml}
${headerFooterXml}
</div>
</body>
</html>`;

            const safeFile = PENAAI_UTILS.slugifyFilename(bd.judul || project.name);
            this.downloadBlob('\ufeff' + fullHtml, `Naskah_${safeFile}.doc`, 'application/msword;charset=utf-8');
        },

        buildPrintHtml(project) {
            const bd = project.bookData || {};
            const prefs = project.exportPrefs || {};
            const dims = this.getPageDims(prefs.paperSize || 'A5');
            const font = prefs.fontFamily || 'Times New Roman';
            const lineH = parseFloat(prefs.lineSpacing || '1.5') || 1.5;
            const headerLabel = prefs.headerText || bd.judul || 'Naskah Buku';
            const ordered = this.ensureFinalOrder(project).filter(i => i.included);
            if (!ordered.length) throw new Error('Belum ada bagian naskah yang dipilih untuk dicetak/PDF.');

            const safeJudul = PENAAI_UTILS.escapeHtml(bd.judul || 'Naskah Buku');
            const safeSub = PENAAI_UTILS.escapeHtml(bd.subjudul || '');
            const safePenulis = PENAAI_UTILS.escapeHtml(bd.penulis || 'Penulis');
            const safePenerbit = PENAAI_UTILS.escapeHtml(bd.penerbit || 'Draf Naskah (PenaAI 76)');
            const safeKota = PENAAI_UTILS.escapeHtml(bd.kotaTerbit || '');
            const safeTahun = PENAAI_UTILS.escapeHtml(bd.tahunTerbit || String(new Date().getFullYear()));
            const safeIsbn = PENAAI_UTILS.escapeHtml(bd.isbn || '-');
            const tblFontPt = Math.max(8.5, dims.baseFontPt - 1.5);

            const pages = [];

            if (prefs.includeTitlePage) {
                pages.push(`
                    <section class="print-section title-page">
                        <p class="tp-cat">${PENAAI_UTILS.escapeHtml(bd.kategori || 'NONFIKSI')}</p>
                        <h1 class="tp-title">${safeJudul.toUpperCase()}</h1>
                        ${safeSub ? `<div class="tp-sub">${safeSub}</div>` : '<div class="tp-sub">&nbsp;</div>'}
                        <p class="tp-author">${safePenulis}</p>
                        <p class="tp-pub">${safePenerbit}<br>${safeKota}${safeKota ? ', ' : ''}${safeTahun}</p>
                    </section>`);
            }

            if (prefs.includeCopyrightPage) {
                pages.push(`
                    <section class="print-section copyright-page">
                        <p class="cp-title">${safeJudul}</p>
                        ${safeSub ? `<p class="cp-sub">${safeSub}</p>` : ''}
                        <p>Hak Cipta &copy; ${safeTahun} oleh ${safePenulis}<br>
                        Hak cipta dilindungi undang-undang. Dilarang memperbanyak sebagian atau seluruh isi buku ini tanpa izin tertulis dari penulis/penerbit.</p>
                        <p><strong>Penerbit:</strong> ${safePenerbit}<br>
                        <strong>Kota / Tahun:</strong> ${safeKota || '-'}, ${safeTahun}<br>
                        <strong>ISBN:</strong> ${safeIsbn}<br>
                        <strong>Kategori:</strong> ${PENAAI_UTILS.escapeHtml(bd.kategori || 'Nonfiksi')}</p>
                        <p class="cp-note"><em>Disusun dengan bantuan studio naskah PenaAI 76. Seluruh fakta, kutipan, dan rujukan akhir menjadi tanggung jawab verifikasi penulis sebelum naik cetak.</em></p>
                    </section>`);
            }

            if (prefs.includeToc) {
                const tocItems = ordered.map(i => `<li>${PENAAI_UTILS.escapeHtml(i.title)}</li>`).join('');
                pages.push(`
                    <section class="print-section toc-page">
                        <h1 class="toc-title">DAFTAR ISI</h1>
                        <ul class="toc-list">${tocItems}</ul>
                    </section>`);
            }

            ordered.forEach(item => {
                const sec = this.resolveSectionObject(project, item);
                if (!sec) return;
                const html = this.cleanExportHtml(PENAAI_UTILS.getSectionHtml(sec, {
                    highlightVerify: !prefs.stripVerifyTags,
                    stripVerify: !!prefs.stripVerifyTags
                }));
                if (html) {
                    pages.push(`<section class="print-section book-chapter">${html}</section>`);
                }
            });

            const safeHeaderCss = String(headerLabel).replace(/\\/g, '\\\\').replace(/"/g, '\\"');

            return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<title>${safeJudul} - Pratinjau Cetak / PDF</title>
<style>
    @page {
        size: ${dims.cssSize};
        margin: ${dims.margin};
        ${prefs.includePageNumbers ? `
        @top-right { content: "${safeHeaderCss}"; font-family: '${font}', Georgia, serif; font-size: 8.5pt; color: #64748b; }
        @bottom-center { content: counter(page); font-family: '${font}', Georgia, serif; font-size: 8.5pt; color: #64748b; }` : ''}
    }
    ${prefs.includeTitlePage && prefs.includePageNumbers ? `
    @page :first {
        @top-right { content: none; }
        @bottom-center { content: none; }
    }` : ''}
    body {
        font-family: '${font}', Georgia, serif;
        font-size: ${dims.baseFontPt}pt;
        line-height: ${lineH};
        color: #1f2937;
        margin: 0 auto;
        max-width: ${dims.previewMaxWidth};
        padding: 1.5rem;
    }
    .toolbar-print {
        background: #1e3a8a;
        color: #fff;
        padding: 10px 16px;
        border-radius: 8px;
        margin-bottom: 24px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        font-family: system-ui, sans-serif;
        font-size: 13px;
    }
    .toolbar-print button {
        background: #fff;
        color: #1e3a8a;
        border: none;
        padding: 7px 14px;
        border-radius: 6px;
        font-weight: 700;
        cursor: pointer;
        white-space: nowrap;
    }
    .print-section + .print-section {
        page-break-before: always;
        break-before: page;
    }
    .title-page {
        text-align: center;
        padding-top: ${dims.titleSpacerTopPt}pt;
    }
    .title-page .tp-cat {
        text-align: center;
        font-size: 9.5pt;
        letter-spacing: 2pt;
        color: #64748b;
        text-transform: uppercase;
        margin: 0 0 22pt 0;
        line-height: 1.3;
    }
    .title-page .tp-title {
        font-size: ${dims.titlePt}pt;
        font-weight: bold;
        color: #0f172a;
        border: none;
        padding: 0;
        margin: 0 0 10pt 0;
        line-height: 1.25;
        text-align: center;
    }
    .title-page .tp-sub {
        font-size: ${dims.subPt}pt;
        font-style: italic;
        color: #334155;
        margin: 0 0 42pt 0;
        line-height: 1.35;
    }
    .title-page .tp-author {
        text-align: center;
        font-size: ${dims.authorPt}pt;
        font-weight: bold;
        color: #1e293b;
        margin: 0 0 42pt 0;
    }
    .title-page .tp-pub {
        text-align: center;
        font-size: 9.5pt;
        color: #64748b;
        margin: 0;
        line-height: 1.4;
    }
    .copyright-page {
        padding-top: ${dims.copyrightTopPt}pt;
        font-size: 9pt;
        color: #334155;
        line-height: 1.4;
    }
    .copyright-page p { text-align: left; margin: 0 0 8pt 0; }
    .copyright-page .cp-title { font-weight: bold; font-size: 10.5pt; color: #0f172a; margin-bottom: 4pt; }
    .copyright-page .cp-sub { font-style: italic; margin-bottom: 10pt; }
    .copyright-page .cp-note { font-size: 8.5pt; color: #64748b; }
    .toc-title { text-align: center; }
    .toc-list { list-style: none; padding-left: 0; margin: 0; }
    .toc-list li {
        border-bottom: 0.5pt dotted #cbd5e1;
        padding: 3.5pt 0;
        margin: 0;
        text-align: left;
        line-height: 1.35;
    }
    h1 {
        font-size: ${dims.h1Pt}pt;
        font-weight: bold;
        color: #0f172a;
        border-bottom: 0.75pt solid #cbd5e1;
        padding-bottom: 4pt;
        margin: 0 0 11pt 0;
        line-height: 1.25;
        page-break-after: avoid;
        break-after: avoid;
    }
    h2 {
        font-size: ${dims.h2Pt}pt;
        font-weight: bold;
        color: #1e293b;
        margin: 13pt 0 6pt 0;
        line-height: 1.3;
        page-break-after: avoid;
        break-after: avoid;
    }
    h3 {
        font-size: ${dims.h3Pt}pt;
        font-weight: bold;
        font-style: italic;
        color: #334155;
        margin: 10pt 0 4pt 0;
        line-height: 1.3;
        page-break-after: avoid;
        break-after: avoid;
    }
    h4 {
        font-size: ${dims.baseFontPt}pt;
        font-weight: bold;
        margin: 8pt 0 3pt 0;
        page-break-after: avoid;
        break-after: avoid;
    }
    p {
        text-align: justify;
        margin: 0 0 7pt 0;
        orphans: 2;
        widows: 2;
    }
    ul, ol { margin: 0 0 8pt 0; padding-left: 18pt; }
    li { margin: 0 0 3pt 0; text-align: justify; }
    blockquote {
        border-left: 3pt solid #3b82f6;
        background: #f8fafc;
        color: #334155;
        padding: 6pt 10pt;
        margin: 8pt 0;
        font-style: italic;
        page-break-inside: avoid;
        break-inside: avoid;
    }
    blockquote p:last-child, .callout-box p:last-child { margin-bottom: 0; }
    .callout-box {
        border-left: 3pt solid #2563eb;
        background: #eff6ff;
        color: #1e3a8a;
        padding: 6pt 10pt;
        margin: 8pt 0;
        page-break-inside: avoid;
        break-inside: avoid;
    }
    .callout-box.callout-case { border-left-color: #059669; background: #ecfdf5; color: #064e3b; }
    .callout-box.callout-warning { border-left-color: #d97706; background: #fffbeb; color: #78350f; }
    .verify-badge {
        background: #fef3c7;
        color: #92400e;
        padding: 1px 4px;
        border-radius: 3px;
        font-size: 8.5pt;
        font-weight: bold;
    }
    table {
        width: 100%;
        border-collapse: collapse;
        table-layout: fixed;
        margin: 8pt 0;
        font-size: ${tblFontPt}pt;
        line-height: 1.35;
        word-wrap: break-word;
    }
    tr { page-break-inside: avoid; break-inside: avoid; }
    th, td {
        border: 0.5pt solid #cbd5e1;
        padding: 4pt 5pt;
        text-align: left;
        vertical-align: top;
        word-wrap: break-word;
    }
    th { background: #f1f5f9; font-weight: bold; color: #0f172a; }
    hr { border: none; border-top: 0.5pt solid #cbd5e1; margin: 10pt 0; }
    @media print {
        .toolbar-print { display: none !important; }
        body { padding: 0; max-width: none; }
    }
</style>
</head>
<body>
    <div class="toolbar-print">
        <span><strong>Pratinjau Siap Cetak (${PENAAI_UTILS.escapeHtml(prefs.paperSize || 'A5')})</strong> — Gunakan "Simpan sebagai PDF" di dialog cetak.</span>
        <button onclick="window.print()">Cetak / Simpan PDF</button>
    </div>
    ${pages.join('\n')}
</body>
</html>`;
        },

        buildMarkdown(project) {
            const bd = project.bookData || {};
            const prefs = project.exportPrefs || {};
            const ordered = this.ensureFinalOrder(project).filter(i => i.included);
            if (!ordered.length) throw new Error('Belum ada bagian naskah yang dipilih.');

            let md = `# ${bd.judul || 'Naskah Buku'}\n`;
            if (bd.subjudul) md += `### ${bd.subjudul}\n`;
            md += `\n**Penulis:** ${bd.penulis || '-'}  \n**Kategori:** ${bd.kategori || '-'}  \n**Tahun:** ${bd.tahunTerbit || new Date().getFullYear()}\n\n---\n\n`;

            ordered.forEach(item => {
                const sec = this.resolveSectionObject(project, item);
                if (!sec) return;
                let text = sec.htmlOverride ? PENAAI_UTILS.htmlToMarkdown(sec.htmlOverride) : (sec.content || '');
                if (prefs.stripVerifyTags) text = PENAAI_UTILS.stripVerifyTags(text);
                md += `${text.trim()}\n\n---\n\n`;
            });
            const safeFile = PENAAI_UTILS.slugifyFilename(bd.judul || project.name);
            this.downloadBlob(md, `Naskah_${safeFile}.md`, 'text/markdown;charset=utf-8');
        },

        buildPlainText(project) {
            const bd = project.bookData || {};
            const prefs = project.exportPrefs || {};
            const ordered = this.ensureFinalOrder(project).filter(i => i.included);
            if (!ordered.length) throw new Error('Belum ada bagian naskah yang dipilih.');

            let out = `${(bd.judul || 'NASKAH BUKU').toUpperCase()}\n`;
            if (bd.subjudul) out += `${bd.subjudul}\n`;
            out += `Penulis: ${bd.penulis || '-'}\n${'='.repeat(50)}\n\n`;

            ordered.forEach(item => {
                const sec = this.resolveSectionObject(project, item);
                if (!sec) return;
                let plain = PENAAI_UTILS.getSectionPlainText(sec);
                if (prefs.stripVerifyTags) plain = PENAAI_UTILS.stripVerifyTags(plain);
                out += `${plain.trim()}\n\n${'-'.repeat(40)}\n\n`;
            });
            const safeFile = PENAAI_UTILS.slugifyFilename(bd.judul || project.name);
            this.downloadBlob(out, `Naskah_${safeFile}.txt`, 'text/plain;charset=utf-8');
        },

        buildProposalWordDoc(project) {
            const bd = project.bookData || {};
            const dims = this.getPageDims('A4');
            const ordered = this.ensureFinalOrder(project);
            let totalWords = 0;
            ordered.forEach(i => {
                const sec = this.resolveSectionObject(project, i);
                if (sec) totalWords += PENAAI_UTILS.countWords(PENAAI_UTILS.getSectionPlainText(sec));
            });
            const estPages = PENAAI_UTILS.estimatePages(totalWords, project.exportPrefs?.wordsPerPage || 275);
            const blurbSec = project.backMatter?.blurb;
            const blurbHtml = blurbSec && (blurbSec.content || blurbSec.htmlOverride)
                ? this.prepareWordSectionHtml(PENAAI_UTILS.getSectionHtml(blurbSec, { highlightVerify: false }), 'Calibri', dims, 145)
                : `<p><em>${PENAAI_UTILS.escapeHtml(bd.deskripsi || 'Lengkapi sinopsis buku di bagian Blurb Sampul Belakang.')}</em></p>`;
            const outlineHtml = project.outlineContent
                ? this.prepareWordSectionHtml(PENAAI_UTILS.renderMarkdown(project.outlineContent, { highlightVerify: false }), 'Calibri', dims, 145)
                : '<p><em>Kerangka belum dibuat.</em></p>';
            const firstChap = project.chapters.find(c => c && (c.content || c.htmlOverride));
            const sampleHtml = firstChap
                ? this.prepareWordSectionHtml(PENAAI_UTILS.getSectionHtml(firstChap, { highlightVerify: false }), 'Calibri', dims, 145)
                : '<p><em>Belum ada bab sampel tertulis.</em></p>';

            const wordPageBreak = '<br clear="all" style="page-break-before:always; mso-special-character:line-break;" />';

            const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8">
<title>Proposal Penerbit - ${PENAAI_UTILS.escapeHtml(bd.judul || 'Buku')}</title>
<!--[if gte mso 9]>
<xml>
 <w:WordDocument>
  <w:View>Print</w:View>
  <w:Zoom>100</w:Zoom>
  <w:DoNotOptimizeForBrowser/>
  <w:DoNotOrganizeInFolder/>
 </w:WordDocument>
</xml>
<![endif]-->
<style>
    @page { size: 21.0cm 29.7cm; margin: 2.2cm; mso-page-orientation: portrait; }
    @page WordSection1 { size: 21.0cm 29.7cm; margin: 2.2cm; }
    div.WordSection1 { page: WordSection1; }
    body { font-family: 'Calibri', Arial, sans-serif; font-size: 11pt; line-height: 145%; color: #1f2937; margin: 0; }
    h1 { font-size: 18pt; color: #1e3a8a; border-bottom: 1.5pt solid #2563eb; padding-bottom: 4pt; margin: 0 0 10pt 0; page-break-after: avoid; }
    h2 { font-size: 13pt; color: #1e293b; margin: 14pt 0 6pt 0; page-break-after: avoid; }
    p { margin: 0 0 7pt 0; text-align: justify; line-height: 145%; }
    table { width: 100%; border-collapse: collapse; table-layout: fixed; margin: 8pt 0; word-wrap: break-word; }
    tr { page-break-inside: avoid; }
    th, td { border: 0.5pt solid #cbd5e1; padding: 5pt 7pt; text-align: left; vertical-align: top; word-wrap: break-word; }
    th { background: #eff6ff; width: 32%; font-weight: bold; }
</style>
</head>
<body>
<div class="WordSection1">
    <p style="font-size:9pt; color:#64748b; text-transform:uppercase; letter-spacing:1.5pt; margin-bottom:4pt;">PROPOSAL PENERBITAN BUKU NONFIKSI</p>
    <h1>${PENAAI_UTILS.escapeHtml(bd.judul || 'Judul Buku')}</h1>
    ${bd.subjudul ? `<p style="font-size:13pt; font-style:italic; color:#334155;">${PENAAI_UTILS.escapeHtml(bd.subjudul)}</p>` : ''}

    <h2>1. Identitas &amp; Spesifikasi Naskah</h2>
    <table border="1" cellspacing="0" cellpadding="5" width="100%">
        <tr><th>Judul / Subjudul</th><td>${PENAAI_UTILS.escapeHtml(bd.judul || '-')} ${bd.subjudul ? '— ' + PENAAI_UTILS.escapeHtml(bd.subjudul) : ''}</td></tr>
        <tr><th>Nama Penulis</th><td>${PENAAI_UTILS.escapeHtml(bd.penulis || '-')}</td></tr>
        <tr><th>Kategori / Tema</th><td>${PENAAI_UTILS.escapeHtml(bd.kategori || '-')} / ${PENAAI_UTILS.escapeHtml(bd.tema || '-')}</td></tr>
        <tr><th>Target Pembaca</th><td>${PENAAI_UTILS.escapeHtml(bd.targetPembaca || '-')}</td></tr>
        <tr><th>Gaya &amp; Kedalaman</th><td>${PENAAI_UTILS.escapeHtml(bd.gayaPenulisan || '-')} | ${PENAAI_UTILS.escapeHtml(bd.sudutPandang || '-')} | ${PENAAI_UTILS.escapeHtml(bd.kedalaman || '-')}</td></tr>
        <tr><th>Target Jumlah Bab / Halaman</th><td>${PENAAI_UTILS.escapeHtml(bd.estimasiBab)} bab / ± ${PENAAI_UTILS.escapeHtml(bd.estimasiHalaman)} halaman (${PENAAI_UTILS.escapeHtml(project.exportPrefs?.paperSize || 'A5')})</td></tr>
        <tr><th>Progres Naskah Saat Ini</th><td>${totalWords.toLocaleString('id-ID')} kata (± ${estPages} halaman buku)</td></tr>
    </table>

    <h2>2. Deskripsi &amp; Tujuan Transformasi Buku</h2>
    <p>${PENAAI_UTILS.escapeHtml(bd.deskripsi || '-')}</p>
    <p><strong>Tujuan Utama:</strong> ${PENAAI_UTILS.escapeHtml(bd.tujuan || '-')}</p>

    <h2>3. Nilai Pembeda (Unique Selling Proposition / USP)</h2>
    <p>${PENAAI_UTILS.escapeHtml(bd.usp || 'Lengkapi keunggulan unik buku ini dibanding buku kompetitor di pasaran.')}</p>

    <h2>4. Sinopsis / Blurb Sampul Belakang</h2>
    ${blurbHtml}

    <h2>5. Analisis Kompetitor (Template Lengkapi Penulis)</h2>
    <table border="1" cellspacing="0" cellpadding="5" width="100%">
        <tr><th>Judul Buku Pembanding</th><th>Kelebihan Buku Pembanding</th><th>Celah yang Diisi Buku Ini</th></tr>
        <tr><td>[Buku Kompetitor 1]</td><td>[Kelebihan]</td><td>[Nilai beda Anda]</td></tr>
        <tr><td>[Buku Kompetitor 2]</td><td>[Kelebihan]</td><td>[Nilai beda Anda]</td></tr>
    </table>

    <h2>6. Profil Penulis &amp; Rencana Promosi</h2>
    <p>${PENAAI_UTILS.escapeHtml(bd.bioPenulis || 'Lengkapi biografi singkat, kredibilitas, pengalaman, dan basis pembaca/komunitas penulis.')}</p>

    ${wordPageBreak}
    <h2>7. Kerangka Lengkap / Daftar Isi</h2>
    ${outlineHtml}

    ${wordPageBreak}
    <h2>8. Contoh Sampel Naskah</h2>
    ${sampleHtml}
</div>
</body></html>`;
            const safeFile = PENAAI_UTILS.slugifyFilename(bd.judul || project.name);
            this.downloadBlob('\ufeff' + html, `Proposal_Penerbit_${safeFile}.doc`, 'application/msword;charset=utf-8');
        }
    };

    // Expose cleanly to window
    global.PENAAI_CONSTANTS = PENAAI_CONSTANTS;
    global.PENAAI_UTILS = PENAAI_UTILS;
    global.PENAAI_STORAGE = PENAAI_STORAGE;
    global.PENAAI_DEMO = PENAAI_DEMO;
    global.PENAAI_EXPORT = PENAAI_EXPORT;
})(window);
