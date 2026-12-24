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

        getFontStack(font) {
            const safe = String(font || 'Times New Roman').replace(/['"<>]/g, '').trim() || 'Times New Roman';
            const lower = safe.toLowerCase();
            const sansKeywords = [
                'calibri', 'arial', 'helvetica', 'segoe ui', 'tahoma', 'verdana',
                'trebuchet', 'roboto', 'inter', 'open sans', 'lato', 'source sans',
                'noto sans', 'aptos', 'montserrat', 'poppins'
            ];
            const isSans = sansKeywords.some(k => lower.includes(k));
            return isSans ? `'${safe}', Arial, sans-serif` : `'${safe}', 'Times New Roman', serif`;
        },

        getPageDims(paperSize) {
            if (paperSize === 'A5') {
                return {
                    cssSize: '14.8cm 21cm',
                    wordSize: '14.8cm 21.0cm',
                    margin: '1.5cm 1.4cm 1.5cm 1.8cm',
                    headerMargin: '0.75cm',
                    footerMargin: '0.75cm',
                    baseFontPt: 10,
                    h1Pt: 14.5,
                    h2Pt: 12,
                    h3Pt: 10.5,
                    titlePt: 20,
                    subPt: 11.5,
                    authorPt: 12,
                    titleSpacerTopPt: 40,
                    copyrightTopPt: 58,
                    previewMaxWidth: '14.8cm',
                    label: 'A5 (14,8 × 21 cm — Standar Populer)'
                };
            }
            if (paperSize === 'UNESCO') {
                return {
                    cssSize: '15.5cm 23cm',
                    wordSize: '15.5cm 23.0cm',
                    margin: '1.6cm 1.5cm 1.6cm 1.9cm',
                    headerMargin: '0.8cm',
                    footerMargin: '0.8cm',
                    baseFontPt: 10,
                    h1Pt: 15,
                    h2Pt: 12,
                    h3Pt: 10.5,
                    titlePt: 21,
                    subPt: 11.5,
                    authorPt: 12.5,
                    titleSpacerTopPt: 54,
                    copyrightTopPt: 78,
                    previewMaxWidth: '15.5cm',
                    label: 'UNESCO (15,5 × 23 cm — Standar Nonfiksi)'
                };
            }
            return {
                cssSize: '21cm 29.7cm',
                wordSize: '21.0cm 29.7cm',
                margin: '2.0cm 2.0cm 2.0cm 2.2cm',
                headerMargin: '1.0cm',
                footerMargin: '1.0cm',
                baseFontPt: 10.5,
                h1Pt: 16,
                h2Pt: 12.5,
                h3Pt: 11,
                titlePt: 24,
                subPt: 13,
                authorPt: 13,
                titleSpacerTopPt: 88,
                copyrightTopPt: 128,
                previewMaxWidth: '21cm',
                label: 'A4 (21 × 29,7 cm — Draf Redaksi)'
            };
        },

        getWordTypography(font, dims, rawLineSpacing) {
            const parsed = parseFloat(rawLineSpacing);
            const rawLineH = Number.isFinite(parsed) && parsed > 0 ? Math.min(Math.max(parsed, 1.0), 1.6) : 1.25;
            const roundHalf = v => Math.round(v * 2) / 2;
            const basePt = dims.baseFontPt;
            const exactLinePt = Math.max(basePt + 2, roundHalf(basePt * rawLineH));
            const boxFontPt = Math.max(8.5, roundHalf(basePt - 0.5));
            const boxLinePt = Math.max(boxFontPt + 1.5, roundHalf(boxFontPt * Math.min(rawLineH, 1.35)));
            const tblFontPt = Math.max(8, roundHalf(basePt - 1.5));
            const tblLinePt = Math.max(tblFontPt + 1.5, roundHalf(tblFontPt * 1.25));
            return {
                fontStack: this.getFontStack(font),
                basePt,
                lineH: rawLineH,
                exactLinePt,
                linePct: Math.round(rawLineH * 100),
                paraBottomPt: basePt <= 10 ? 3.5 : 4.5,
                listItemBottomPt: 1.5,
                boxFontPt,
                boxLinePt,
                tblFontPt,
                tblLinePt,
                h1LinePt: Math.ceil(dims.h1Pt * 1.2),
                h2LinePt: Math.ceil(dims.h2Pt * 1.22),
                h3LinePt: Math.ceil(dims.h3Pt * 1.25),
                h4LinePt: Math.ceil(basePt * 1.25)
            };
        },

        pStyle(opts) {
            const {
                fontStack, sizePt, linePt, lineRule = 'exactly',
                topPt = 0, bottomPt = 3.5, leftPt = 0, rightPt = 0,
                align = 'justify', extra = ''
            } = opts;
            return `font-family:${fontStack}; font-size:${sizePt}pt; line-height:${linePt}pt; mso-line-height-rule:${lineRule}; margin-top:${topPt}pt; margin-right:${rightPt}pt; margin-bottom:${bottomPt}pt; margin-left:${leftPt}pt; mso-margin-top-alt:${topPt}pt; mso-margin-bottom-alt:${bottomPt}pt; text-align:${align}; mso-pagination:widow-orphan;${extra ? ' ' + extra : ''}`;
        },

        convertCheckboxesForWord(html) {
            return String(html || '')
                .replace(/<input[^>]*type=["']checkbox["'][^>]*checked[^>]*>/gi, '&#9745; ')
                .replace(/<input[^>]*type=["']checkbox["'][^>]*>/gi, '&#9744; ');
        },

        cleanExportHtml(html) {
            return String(html || '')
                .replace(/<p[^>]*>\s*(?:&nbsp;|&#160;|<br\s*\/?>|\s)*<\/p>/gi, '')
                .replace(/(?:<br\s*\/?>\s*){2,}/gi, '<br />')
                .replace(/(<(?:p|li|td|th|div)[^>]*>)\s*(?:<br\s*\/?>\s*)+/gi, '$1')
                .replace(/(?:<br\s*\/?>\s*)+(<\/(?:p|li|td|th|div)>)/gi, '$1')
                .replace(/^\s*(?:<hr\s*\/?>\s*)+/i, '')
                .replace(/(?:<hr\s*\/?>\s*)+\s*$/i, '')
                .trim();
        },

        addPageBreakToFirstBlock(html) {
            if (!html) return html;
            try {
                const parser = new DOMParser();
                const doc = parser.parseFromString(`<div id="pb-root">${html}</div>`, 'text/html');
                const root = doc.getElementById('pb-root');
                if (!root) return html;
                const firstEl = root.firstElementChild;
                if (!firstEl) return html;

                const tag = firstEl.tagName.toLowerCase();
                if (tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'h4' || tag === 'p') {
                    const prev = (firstEl.getAttribute('style') || '').trim();
                    const sep = prev ? (prev.endsWith(';') ? ' ' : '; ') : '';
                    firstEl.setAttribute('style', `${prev}${sep}page-break-before:always; break-before:page;`);
                    return root.innerHTML;
                }

                // Fallback jika elemen pertama adalah tabel/list/div: paragraf tipis 1pt tanpa halaman kosong ganda
                const brk = doc.createElement('p');
                brk.setAttribute('style', 'page-break-before:always; break-before:page; margin-top:0pt; margin-right:0pt; margin-bottom:0pt; margin-left:0pt; mso-margin-top-alt:0pt; mso-margin-bottom-alt:0pt; padding:0pt; font-size:1pt; line-height:1pt; mso-line-height-rule:exactly;');
                brk.innerHTML = '&nbsp;';
                root.insertBefore(brk, firstEl);
                return root.innerHTML;
            } catch (e) {
                return `<p style="page-break-before:always; break-before:page; margin-top:0pt; margin-bottom:0pt; mso-margin-top-alt:0pt; mso-margin-bottom-alt:0pt; font-size:1pt; line-height:1pt; mso-line-height-rule:exactly;">&nbsp;</p>${html}`;
            }
        },

        estimateColumnWidths(tbl) {
            const rows = Array.from(tbl.querySelectorAll('tr')).filter(tr => tr.closest('table') === tbl);
            if (!rows.length) return null;
            const hasSpans = Array.from(tbl.querySelectorAll('th, td'))
                .filter(c => c.closest('table') === tbl)
                .some(c => parseInt(c.getAttribute('colspan') || '1', 10) > 1 || parseInt(c.getAttribute('rowspan') || '1', 10) > 1);
            if (hasSpans) return null;

            const firstCells = Array.from(rows[0].children).filter(el => el.tagName === 'TH' || el.tagName === 'TD');
            const colCount = firstCells.length;
            if (colCount < 2 || colCount > 8) return null;

            const weights = new Array(colCount).fill(8);
            rows.forEach(tr => {
                const cells = Array.from(tr.children).filter(el => el.tagName === 'TH' || el.tagName === 'TD');
                for (let c = 0; c < colCount; c++) {
                    const txt = cells[c] ? (cells[c].textContent || '').replace(/\s+/g, ' ').trim() : '';
                    const w = Math.min(140, Math.max(8, txt.length));
                    if (w > weights[c]) weights[c] = w;
                }
            });

            const scaled = weights.map(w => Math.sqrt(w));
            const total = scaled.reduce((a, b) => a + b, 0) || 1;
            const minPct = colCount <= 5 ? 10 : 8;
            const floored = scaled.map(s => Math.max(minPct, (s / total) * 100));
            const flooredSum = floored.reduce((a, b) => a + b, 0) || 1;
            const pcts = floored.map(f => Math.round((f / flooredSum) * 100));
            const diff = 100 - pcts.reduce((a, b) => a + b, 0);
            if (diff !== 0) {
                const maxIdx = pcts.indexOf(Math.max(...pcts));
                pcts[maxIdx] += diff;
            }
            return pcts;
        },

        prepareWordSectionHtml(secHtml, font, dims, linePctOrSpacing) {
            const cleaned = this.convertCheckboxesForWord(this.cleanExportHtml(secHtml));
            const numericVal = parseFloat(linePctOrSpacing);
            const rawLineH = Number.isFinite(numericVal)
                ? (numericVal > 10 ? numericVal / 100 : numericVal)
                : 1.25;
            const typo = this.getWordTypography(font, dims, rawLineH);

            try {
                const parser = new DOMParser();
                const doc = parser.parseFromString(`<div>${cleaned}</div>`, 'text/html');
                const root = doc.body.firstElementChild;
                if (!root) return cleaned;

                const unwrapSinglePInListItem = (container) => {
                    Array.from(container.querySelectorAll('li')).forEach(li => {
                        const elementChildren = Array.from(li.children);
                        if (elementChildren.length === 1 && elementChildren[0].tagName.toLowerCase() === 'p') {
                            const hasOuterText = Array.from(li.childNodes).some(
                                n => n.nodeType === 3 && (n.textContent || '').replace(/\u00a0/g, '').trim() !== ''
                            );
                            if (!hasOuterText) {
                                const onlyP = elementChildren[0];
                                while (onlyP.firstChild) {
                                    li.insertBefore(onlyP.firstChild, onlyP);
                                }
                                onlyP.remove();
                            }
                        }
                    });
                };

                // 1. Bersihkan elemen kosong, <p> tunggal dalam <li>, dan <hr> berlebih
                Array.from(root.querySelectorAll('p')).forEach(p => {
                    const txt = (p.textContent || '').replace(/\u00a0/g, '').trim();
                    if (!txt && !p.querySelector('img, table, hr')) p.remove();
                });
                Array.from(root.querySelectorAll('div')).forEach(div => {
                    const txt = (div.textContent || '').replace(/\u00a0/g, '').trim();
                    if (!txt && !div.querySelector('img, table, hr')) div.remove();
                });
                unwrapSinglePInListItem(root);

                const isHeading = el => el && /^h[1-4]$/i.test(el.tagName);
                Array.from(root.querySelectorAll('hr')).forEach(hr => {
                    const prev = hr.previousElementSibling;
                    const next = hr.nextElementSibling;
                    if (!prev || !next || isHeading(prev) || isHeading(next) || prev.tagName.toLowerCase() === 'hr') {
                        hr.remove();
                    }
                });

                // 2. Rapikan tabel konten asli (sebelum callout/blockquote dikonversi menjadi tabel)
                Array.from(root.querySelectorAll('table')).forEach(tbl => {
                    tbl.setAttribute('border', '1');
                    tbl.setAttribute('cellspacing', '0');
                    tbl.setAttribute('cellpadding', '3');
                    tbl.setAttribute('width', '100%');
                    tbl.setAttribute('style', `border-collapse:collapse; width:100%; table-layout:auto; mso-table-lspace:0pt; mso-table-rspace:0pt; margin-top:4pt; margin-bottom:5pt; mso-margin-top-alt:4pt; mso-margin-bottom-alt:5pt; font-family:${typo.fontStack}; font-size:${typo.tblFontPt}pt; line-height:${typo.tblLinePt}pt; mso-line-height-rule:at-least; border:0.5pt solid #cbd5e1; word-wrap:break-word;`);

                    const colWidths = this.estimateColumnWidths(tbl);
                    if (colWidths) {
                        const oldCg = tbl.querySelector('colgroup');
                        if (oldCg) oldCg.remove();
                        const cg = doc.createElement('colgroup');
                        colWidths.forEach(w => {
                            const col = doc.createElement('col');
                            col.setAttribute('style', `width:${w}%;`);
                            cg.appendChild(col);
                        });
                        tbl.insertBefore(cg, tbl.firstChild);
                    }

                    const tblRows = Array.from(tbl.querySelectorAll('tr')).filter(tr => tr.closest('table') === tbl);
                    tblRows.forEach((tr, rowIdx) => {
                        const rowTextLen = (tr.textContent || '').trim().length;
                        const isHeaderRow = !!tr.querySelector('th');
                        const keepRowTogether = isHeaderRow || rowTextLen <= 280;
                        tr.setAttribute('style', `page-break-inside:${keepRowTogether ? 'avoid' : 'auto'};${isHeaderRow ? ' page-break-after:avoid;' : ''}`);

                        const cells = Array.from(tr.children).filter(el => el.tagName === 'TH' || el.tagName === 'TD');
                        cells.forEach((cell, cIdx) => {
                            const isTh = cell.tagName.toLowerCase() === 'th';
                            const align = cell.getAttribute('align') || (cell.style && cell.style.textAlign) || 'left';
                            if (rowIdx === 0 && colWidths && colWidths[cIdx]) {
                                cell.setAttribute('width', `${colWidths[cIdx]}%`);
                            } else {
                                cell.removeAttribute('width');
                            }
                            cell.setAttribute('style', `${isTh ? 'background:#f1f5f9; font-weight:bold; color:#0f172a;' : ''} border:0.5pt solid #cbd5e1; padding:3pt 4.5pt; text-align:${align}; vertical-align:top; word-wrap:break-word; font-family:${typo.fontStack}; font-size:${typo.tblFontPt}pt; line-height:${typo.tblLinePt}pt; mso-line-height-rule:at-least;`);

                            Array.from(cell.querySelectorAll('p')).forEach((p, idx, arr) => {
                                if (p.closest('td, th') !== cell) return;
                                const isLast = idx === arr.length - 1;
                                p.setAttribute('style', this.pStyle({
                                    fontStack: typo.fontStack,
                                    sizePt: typo.tblFontPt,
                                    linePt: typo.tblLinePt,
                                    lineRule: 'at-least',
                                    bottomPt: isLast ? 0 : 2,
                                    align
                                }));
                            });
                            Array.from(cell.querySelectorAll('ul, ol')).forEach(list => {
                                if (list.closest('td, th') !== cell) return;
                                list.setAttribute('style', `margin-top:0pt; margin-right:0pt; margin-bottom:2pt; margin-left:12pt; mso-margin-top-alt:0pt; mso-margin-bottom-alt:2pt; padding:0pt; font-family:${typo.fontStack}; font-size:${typo.tblFontPt}pt; line-height:${typo.tblLinePt}pt; mso-line-height-rule:at-least;`);
                            });
                            Array.from(cell.querySelectorAll('li')).forEach(li => {
                                if (li.closest('td, th') !== cell) return;
                                li.setAttribute('style', `margin-top:0pt; margin-right:0pt; margin-bottom:1pt; margin-left:0pt; mso-margin-top-alt:0pt; mso-margin-bottom-alt:1pt; text-align:left; font-family:${typo.fontStack}; font-size:${typo.tblFontPt}pt; line-height:${typo.tblLinePt}pt; mso-line-height-rule:at-least;`);
                            });
                        });
                    });
                });

                // 3. Konversi callout & blockquote menjadi tabel 1 kolom yang ringkas (tanpa mengunci kotak panjang agar tidak menyisakan ruang kosong besar)
                const wrapBoxAsTable = (el, borderColor, bgColor, textColor, isItalic) => {
                    if (!el.parentNode || el.closest('table')) return;
                    const txtLen = (el.textContent || '').replace(/\s+/g, ' ').trim().length;
                    const keepTogether = txtLen <= 320;

                    const tbl = doc.createElement('table');
                    tbl.setAttribute('border', '0');
                    tbl.setAttribute('cellspacing', '0');
                    tbl.setAttribute('cellpadding', '0');
                    tbl.setAttribute('width', '100%');
                    tbl.setAttribute('style', 'border-collapse:collapse; width:100%; mso-table-lspace:0pt; mso-table-rspace:0pt; margin-top:4pt; margin-bottom:5pt; mso-margin-top-alt:4pt; mso-margin-bottom-alt:5pt; border:none;');

                    const tr = doc.createElement('tr');
                    tr.setAttribute('style', `page-break-inside:${keepTogether ? 'avoid' : 'auto'};`);

                    const td = doc.createElement('td');
                    td.setAttribute('style', `border:none; border-left:2.5pt solid ${borderColor}; background:${bgColor}; color:${textColor}; padding:4pt 8pt; font-family:${typo.fontStack}; font-size:${typo.boxFontPt}pt; line-height:${typo.boxLinePt}pt; mso-line-height-rule:at-least; ${isItalic ? 'font-style:italic;' : ''} word-wrap:break-word;`);
                    td.innerHTML = el.innerHTML;
                    unwrapSinglePInListItem(td);

                    const boxParas = Array.from(td.querySelectorAll('p')).filter(p => p.closest('td') === td);
                    boxParas.forEach((p, idx) => {
                        const isLast = idx === boxParas.length - 1 && !p.nextElementSibling;
                        p.setAttribute('style', this.pStyle({
                            fontStack: typo.fontStack,
                            sizePt: typo.boxFontPt,
                            linePt: typo.boxLinePt,
                            lineRule: 'at-least',
                            bottomPt: isLast ? 0 : 2.5,
                            align: 'left'
                        }));
                    });
                    Array.from(td.querySelectorAll('ul, ol')).filter(l => l.closest('td') === td).forEach(list => {
                        list.setAttribute('style', `margin-top:1pt; margin-right:0pt; margin-bottom:2pt; margin-left:14pt; mso-margin-top-alt:1pt; mso-margin-bottom-alt:2pt; padding:0pt; font-family:${typo.fontStack}; font-size:${typo.boxFontPt}pt; line-height:${typo.boxLinePt}pt; mso-line-height-rule:at-least;`);
                    });
                    Array.from(td.querySelectorAll('li')).filter(li => li.closest('td') === td).forEach(li => {
                        li.setAttribute('style', `margin-top:0pt; margin-right:0pt; margin-bottom:1.5pt; margin-left:0pt; mso-margin-top-alt:0pt; mso-margin-bottom-alt:1.5pt; text-align:left; font-family:${typo.fontStack}; font-size:${typo.boxFontPt}pt; line-height:${typo.boxLinePt}pt; mso-line-height-rule:at-least;`);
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

                // 4. Inline style heading dengan mso-margin-*-alt eksplisit & anti-orphan
                Array.from(root.querySelectorAll('h1')).forEach(h => {
                    h.setAttribute('style', this.pStyle({
                        fontStack: typo.fontStack, sizePt: dims.h1Pt, linePt: typo.h1LinePt, lineRule: 'at-least',
                        topPt: 0, bottomPt: 8, align: 'left',
                        extra: 'font-weight:bold; color:#0f172a; border-bottom:0.75pt solid #cbd5e1; padding-bottom:3pt; page-break-after:avoid; mso-pagination:widow-orphan lines-together;'
                    }));
                });
                Array.from(root.querySelectorAll('h2')).forEach(h => {
                    h.setAttribute('style', this.pStyle({
                        fontStack: typo.fontStack, sizePt: dims.h2Pt, linePt: typo.h2LinePt, lineRule: 'at-least',
                        topPt: 10, bottomPt: 4, align: 'left',
                        extra: 'font-weight:bold; color:#1e293b; page-break-after:avoid; mso-pagination:widow-orphan lines-together;'
                    }));
                });
                Array.from(root.querySelectorAll('h3')).forEach(h => {
                    h.setAttribute('style', this.pStyle({
                        fontStack: typo.fontStack, sizePt: dims.h3Pt, linePt: typo.h3LinePt, lineRule: 'at-least',
                        topPt: 7, bottomPt: 3, align: 'left',
                        extra: 'font-weight:bold; font-style:italic; color:#334155; page-break-after:avoid; mso-pagination:widow-orphan lines-together;'
                    }));
                });
                Array.from(root.querySelectorAll('h4')).forEach(h => {
                    h.setAttribute('style', this.pStyle({
                        fontStack: typo.fontStack, sizePt: dims.baseFontPt, linePt: typo.h4LinePt, lineRule: 'at-least',
                        topPt: 6, bottomPt: 2, align: 'left',
                        extra: 'font-weight:bold; color:#334155; page-break-after:avoid; mso-pagination:widow-orphan lines-together;'
                    }));
                });

                // 5. Paragraf isi, list, gambar, code, badge, dan garis horizontal kompak
                Array.from(root.querySelectorAll('img')).forEach(img => {
                    img.setAttribute('style', 'max-width:100%; height:auto; display:block; margin:4pt auto;');
                });
                Array.from(root.querySelectorAll('p')).forEach(p => {
                    if (p.closest('table') || p.closest('li')) return;
                    const hasRichInline = !!p.querySelector('img, sub, sup');
                    const align = p.getAttribute('align') || (p.style && p.style.textAlign) || (p.querySelector('img') ? 'center' : 'justify');
                    p.setAttribute('style', this.pStyle({
                        fontStack: typo.fontStack,
                        sizePt: typo.basePt,
                        linePt: typo.exactLinePt,
                        lineRule: hasRichInline ? 'at-least' : 'exactly',
                        bottomPt: typo.paraBottomPt,
                        align
                    }));
                });
                Array.from(root.querySelectorAll('ul, ol')).forEach(list => {
                    if (list.closest('table')) return;
                    list.setAttribute('style', `margin-top:2pt; margin-right:0pt; margin-bottom:4.5pt; margin-left:16pt; mso-margin-top-alt:2pt; mso-margin-bottom-alt:4.5pt; padding:0pt; font-family:${typo.fontStack}; font-size:${typo.basePt}pt; line-height:${typo.exactLinePt}pt; mso-line-height-rule:exactly;`);
                });
                Array.from(root.querySelectorAll('li')).forEach(li => {
                    if (li.closest('table')) return;
                    const hasRichInline = !!li.querySelector('img, sub, sup');
                    li.setAttribute('style', this.pStyle({
                        fontStack: typo.fontStack,
                        sizePt: typo.basePt,
                        linePt: typo.exactLinePt,
                        lineRule: hasRichInline ? 'at-least' : 'exactly',
                        bottomPt: typo.listItemBottomPt,
                        align: 'left'
                    }));
                    Array.from(li.querySelectorAll('p')).forEach((p, idx, arr) => {
                        p.setAttribute('style', this.pStyle({
                            fontStack: typo.fontStack,
                            sizePt: typo.basePt,
                            linePt: typo.exactLinePt,
                            lineRule: 'at-least',
                            bottomPt: idx === arr.length - 1 ? 0 : 2,
                            align: 'left'
                        }));
                    });
                });
                Array.from(root.querySelectorAll('pre')).forEach(pre => {
                    pre.setAttribute('style', `font-family:Consolas, 'Courier New', monospace; font-size:${Math.max(8, typo.tblFontPt)}pt; line-height:${Math.max(10, typo.tblLinePt)}pt; mso-line-height-rule:at-least; background:#f8fafc; border:0.5pt solid #cbd5e1; padding:4pt 6pt; margin-top:4pt; margin-bottom:5pt; mso-margin-top-alt:4pt; mso-margin-bottom-alt:5pt; white-space:pre-wrap; word-wrap:break-word;`);
                });
                Array.from(root.querySelectorAll('code')).forEach(code => {
                    if (!code.closest('pre')) {
                        code.setAttribute('style', `font-family:Consolas, 'Courier New', monospace; font-size:${Math.max(8.5, typo.basePt - 1)}pt; background:#f1f5f9;`);
                    }
                });
                Array.from(root.querySelectorAll('span.verify-badge')).forEach(sp => {
                    sp.removeAttribute('class');
                    sp.setAttribute('style', 'background:#fef3c7; color:#92400e; font-weight:bold; font-size:8pt;');
                });
                Array.from(root.querySelectorAll('hr')).forEach(hr => {
                    const line = doc.createElement('p');
                    line.setAttribute('style', 'margin-top:3pt; margin-right:0pt; margin-bottom:4pt; margin-left:0pt; mso-margin-top-alt:3pt; mso-margin-bottom-alt:4pt; border-bottom:0.5pt solid #cbd5e1; font-size:1pt; line-height:1pt; mso-line-height-rule:exactly;');
                    line.innerHTML = '&nbsp;';
                    hr.parentNode.replaceChild(line, hr);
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
            const typo = this.getWordTypography(font, dims, prefs.lineSpacing || '1.25');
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

            const pages = [];

            if (prefs.includeTitlePage) {
                pages.push(
                    `<p style="${this.pStyle({ fontStack: typo.fontStack, sizePt: 9, linePt: 12, lineRule: 'at-least', topPt: dims.titleSpacerTopPt, bottomPt: 16, align: 'center', extra: 'letter-spacing:2pt; color:#64748b; text-transform:uppercase;' })}">${PENAAI_UTILS.escapeHtml(bd.kategori || 'NONFIKSI')}</p>` +
                    `<p style="${this.pStyle({ fontStack: typo.fontStack, sizePt: dims.titlePt, linePt: Math.ceil(dims.titlePt * 1.2), lineRule: 'at-least', topPt: 0, bottomPt: 8, align: 'center', extra: 'font-weight:bold; color:#0f172a;' })}">${safeJudul.toUpperCase()}</p>` +
                    (safeSub
                        ? `<p style="${this.pStyle({ fontStack: typo.fontStack, sizePt: dims.subPt, linePt: Math.ceil(dims.subPt * 1.3), lineRule: 'at-least', topPt: 0, bottomPt: 30, align: 'center', extra: 'font-style:italic; color:#334155;' })}">${safeSub}</p>`
                        : `<p style="${this.pStyle({ fontStack: typo.fontStack, sizePt: 10, linePt: 12, lineRule: 'exactly', topPt: 0, bottomPt: 30, align: 'center' })}">&nbsp;</p>`) +
                    `<p style="${this.pStyle({ fontStack: typo.fontStack, sizePt: dims.authorPt, linePt: Math.ceil(dims.authorPt * 1.25), lineRule: 'at-least', topPt: 0, bottomPt: 30, align: 'center', extra: 'font-weight:bold; color:#1e293b;' })}">${safePenulis}</p>` +
                    `<p style="${this.pStyle({ fontStack: typo.fontStack, sizePt: 9, linePt: 12.5, lineRule: 'at-least', topPt: 0, bottomPt: 0, align: 'center', extra: 'color:#64748b;' })}">${safePenerbit}<br />${safeKota}${safeKota ? ', ' : ''}${safeTahun}</p>`
                );
            }

            if (prefs.includeCopyrightPage) {
                pages.push(
                    `<p style="${this.pStyle({ fontStack: typo.fontStack, sizePt: 10, linePt: 13, lineRule: 'at-least', topPt: dims.copyrightTopPt, bottomPt: 3, align: 'left', extra: 'font-weight:bold; color:#0f172a;' })}">${safeJudul}</p>` +
                    (safeSub ? `<p style="${this.pStyle({ fontStack: typo.fontStack, sizePt: 9, linePt: 12, lineRule: 'at-least', topPt: 0, bottomPt: 8, align: 'left', extra: 'font-style:italic; color:#334155;' })}">${safeSub}</p>` : '') +
                    `<p style="${this.pStyle({ fontStack: typo.fontStack, sizePt: 8.5, linePt: 12, lineRule: 'at-least', topPt: 0, bottomPt: 6, align: 'left', extra: 'color:#334155;' })}">Hak Cipta &copy; ${safeTahun} oleh ${safePenulis}<br />Hak cipta dilindungi undang-undang. Dilarang memperbanyak sebagian atau seluruh isi buku ini tanpa izin tertulis dari penulis/penerbit.</p>` +
                    `<p style="${this.pStyle({ fontStack: typo.fontStack, sizePt: 8.5, linePt: 12, lineRule: 'at-least', topPt: 0, bottomPt: 6, align: 'left', extra: 'color:#334155;' })}"><strong>Penerbit:</strong> ${safePenerbit}<br /><strong>Kota / Tahun:</strong> ${safeKota || '-'}, ${safeTahun}<br /><strong>ISBN:</strong> ${safeIsbn}<br /><strong>Kategori:</strong> ${PENAAI_UTILS.escapeHtml(bd.kategori || 'Nonfiksi')}</p>` +
                    `<p style="${this.pStyle({ fontStack: typo.fontStack, sizePt: 8, linePt: 11, lineRule: 'at-least', topPt: 0, bottomPt: 0, align: 'left', extra: 'color:#64748b;' })}"><em>Disusun dengan bantuan studio naskah PenaAI 76. Seluruh fakta, kutipan, dan rujukan akhir menjadi tanggung jawab verifikasi penulis sebelum naik cetak.</em></p>`
                );
            }

            if (prefs.includeToc) {
                const tocFontPt = Math.max(9, typo.basePt - 0.5);
                const tocLinePt = Math.ceil(tocFontPt * 1.25);
                const tocRows = ordered.map(item =>
                    `<tr style="page-break-inside:avoid;"><td style="border:none; border-bottom:0.5pt dotted #cbd5e1; padding:2pt 0; font-family:${typo.fontStack}; font-size:${tocFontPt}pt; line-height:${tocLinePt}pt; mso-line-height-rule:at-least; color:#1f2937;">${PENAAI_UTILS.escapeHtml(item.title)}</td></tr>`
                ).join('');
                pages.push(
                    `<p style="${this.pStyle({ fontStack: typo.fontStack, sizePt: dims.h1Pt, linePt: typo.h1LinePt, lineRule: 'at-least', topPt: 0, bottomPt: 10, align: 'center', extra: 'font-weight:bold; color:#0f172a; border-bottom:0.75pt solid #cbd5e1; padding-bottom:4pt; page-break-after:avoid;' })}">DAFTAR ISI</p>` +
                    `<table border="0" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse; width:100%; border:none; mso-table-lspace:0pt; mso-table-rspace:0pt;">${tocRows}</table>`
                );
            }

            ordered.forEach(item => {
                const sec = this.resolveSectionObject(project, item);
                if (!sec) return;
                const rawHtml = PENAAI_UTILS.getSectionHtml(sec, {
                    highlightVerify: !prefs.stripVerifyTags,
                    stripVerify: !!prefs.stripVerifyTags
                });
                const wordSecHtml = this.prepareWordSectionHtml(rawHtml, font, dims, typo.lineH);
                if (wordSecHtml) {
                    pages.push(wordSecHtml);
                }
            });

            // Pemutus halaman native Word (page-break-before pada elemen pertama tiap bagian) tanpa <br clear="all">
            const combinedBodyHtml = pages
                .map((pg, idx) => (idx === 0 ? pg : this.addPageBreakToFirstBlock(pg)))
                .join('\n');

            // Diletakkan DI LUAR WordSection1 dan tanpa margin 900in agar tidak membuat halaman hantu
            const headerFooterXml = prefs.includePageNumbers ? `
<table id="hrdftrtbl" border="0" cellspacing="0" cellpadding="0" style="position:absolute; left:-9999pt; top:-9999pt; width:1pt; height:1pt; overflow:hidden; visibility:hidden; border:none; border-collapse:collapse; margin:0; padding:0;">
    <tr>
        <td style="border:none; padding:0;">
            <div style="mso-element:header" id="h1">
                <p class="MsoHeader" style="margin-top:0pt; margin-bottom:0pt; mso-margin-top-alt:0pt; mso-margin-bottom-alt:0pt; font-size:8pt; line-height:10pt; mso-line-height-rule:at-least; color:#64748b; text-align:right; font-family:${typo.fontStack}; border-bottom:0.5pt solid #e2e8f0; padding-bottom:2pt;">${PENAAI_UTILS.escapeHtml(headerLabel)}</p>
            </div>
        </td>
        <td style="border:none; padding:0;">
            <div style="mso-element:footer" id="f1">
                <p class="MsoFooter" style="margin-top:0pt; margin-bottom:0pt; mso-margin-top-alt:0pt; mso-margin-bottom-alt:0pt; font-size:8pt; line-height:10pt; mso-line-height-rule:at-least; color:#64748b; text-align:center; font-family:${typo.fontStack};"><!--[if supportFields]><span style='mso-element:field-begin'></span> PAGE <span style='mso-element:field-separator'></span><![endif]-->1<!--[if supportFields]><span style='mso-element:field-end'></span><![endif]--></p>
            </div>
        </td>
        ${prefs.includeTitlePage ? `
        <td style="border:none; padding:0;">
            <div style="mso-element:header" id="fh1"><p class="MsoHeader" style="margin:0pt; mso-margin-top-alt:0pt; mso-margin-bottom-alt:0pt; font-size:1pt; line-height:1pt; mso-line-height-rule:exactly;"></p></div>
        </td>
        <td style="border:none; padding:0;">
            <div style="mso-element:footer" id="ff1"><p class="MsoFooter" style="margin:0pt; mso-margin-top-alt:0pt; mso-margin-bottom-alt:0pt; font-size:1pt; line-height:1pt; mso-line-height-rule:exactly;"></p></div>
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
        font-family: ${typo.fontStack};
        font-size: ${typo.basePt}pt;
        line-height: ${typo.exactLinePt}pt;
        mso-line-height-rule: exactly;
        color: #1f2937;
        margin: 0;
        padding: 0;
    }
    p.MsoNormal, li.MsoNormal, div.MsoNormal {
        font-family: ${typo.fontStack};
        font-size: ${typo.basePt}pt;
        line-height: ${typo.exactLinePt}pt;
        mso-line-height-rule: exactly;
        margin-top: 0pt;
        margin-right: 0pt;
        margin-bottom: ${typo.paraBottomPt}pt;
        margin-left: 0pt;
        mso-margin-top-alt: 0pt;
        mso-margin-bottom-alt: ${typo.paraBottomPt}pt;
        text-align: justify;
        mso-pagination: widow-orphan;
    }
    p.MsoHeader, p.MsoFooter {
        margin-top: 0pt;
        margin-bottom: 0pt;
        mso-margin-top-alt: 0pt;
        mso-margin-bottom-alt: 0pt;
        font-size: 8pt;
        line-height: 10pt;
        mso-line-height-rule: at-least;
        color: #64748b;
    }
    h1 {
        font-family: ${typo.fontStack};
        font-size: ${dims.h1Pt}pt;
        font-weight: bold;
        color: #0f172a;
        margin-top: 0pt;
        margin-bottom: 8pt;
        mso-margin-top-alt: 0pt;
        mso-margin-bottom-alt: 8pt;
        line-height: ${typo.h1LinePt}pt;
        mso-line-height-rule: at-least;
        border-bottom: 0.75pt solid #cbd5e1;
        padding-bottom: 3pt;
        page-break-after: avoid;
        mso-pagination: widow-orphan lines-together;
    }
    h2 {
        font-family: ${typo.fontStack};
        font-size: ${dims.h2Pt}pt;
        font-weight: bold;
        color: #1e293b;
        margin-top: 10pt;
        margin-bottom: 4pt;
        mso-margin-top-alt: 10pt;
        mso-margin-bottom-alt: 4pt;
        line-height: ${typo.h2LinePt}pt;
        mso-line-height-rule: at-least;
        page-break-after: avoid;
        mso-pagination: widow-orphan lines-together;
    }
    h3 {
        font-family: ${typo.fontStack};
        font-size: ${dims.h3Pt}pt;
        font-weight: bold;
        font-style: italic;
        color: #334155;
        margin-top: 7pt;
        margin-bottom: 3pt;
        mso-margin-top-alt: 7pt;
        mso-margin-bottom-alt: 3pt;
        line-height: ${typo.h3LinePt}pt;
        mso-line-height-rule: at-least;
        page-break-after: avoid;
        mso-pagination: widow-orphan lines-together;
    }
    p {
        margin-top: 0pt;
        margin-bottom: ${typo.paraBottomPt}pt;
        mso-margin-top-alt: 0pt;
        mso-margin-bottom-alt: ${typo.paraBottomPt}pt;
        text-align: justify;
        line-height: ${typo.exactLinePt}pt;
        mso-line-height-rule: exactly;
        mso-pagination: widow-orphan;
    }
    ul, ol {
        margin-top: 2pt;
        margin-bottom: 4.5pt;
        margin-left: 16pt;
        mso-margin-top-alt: 2pt;
        mso-margin-bottom-alt: 4.5pt;
        padding: 0pt;
    }
    li {
        margin-top: 0pt;
        margin-bottom: ${typo.listItemBottomPt}pt;
        mso-margin-top-alt: 0pt;
        mso-margin-bottom-alt: ${typo.listItemBottomPt}pt;
        text-align: left;
        line-height: ${typo.exactLinePt}pt;
        mso-line-height-rule: exactly;
        mso-pagination: widow-orphan;
    }
    th { background-color: #f1f5f9; font-weight: bold; }
</style>
</head>
<body>
<div class="WordSection1">
${combinedBodyHtml}
</div>
${headerFooterXml}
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
            const typo = this.getWordTypography(font, dims, prefs.lineSpacing || '1.25');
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
        @top-right { content: "${safeHeaderCss}"; font-family: ${typo.fontStack}; font-size: 8pt; color: #64748b; }
        @bottom-center { content: counter(page); font-family: ${typo.fontStack}; font-size: 8pt; color: #64748b; }` : ''}
    }
    ${prefs.includeTitlePage && prefs.includePageNumbers ? `
    @page :first {
        @top-right { content: none; }
        @bottom-center { content: none; }
    }` : ''}
    body {
        font-family: ${typo.fontStack};
        font-size: ${typo.basePt}pt;
        line-height: ${typo.exactLinePt}pt;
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
        font-size: 9pt;
        letter-spacing: 2pt;
        color: #64748b;
        text-transform: uppercase;
        margin: 0 0 16pt 0;
        line-height: 1.3;
    }
    .title-page .tp-title {
        font-size: ${dims.titlePt}pt;
        font-weight: bold;
        color: #0f172a;
        border: none;
        padding: 0;
        margin: 0 0 8pt 0;
        line-height: 1.2;
        text-align: center;
    }
    .title-page .tp-sub {
        font-size: ${dims.subPt}pt;
        font-style: italic;
        color: #334155;
        margin: 0 0 30pt 0;
        line-height: 1.3;
    }
    .title-page .tp-author {
        text-align: center;
        font-size: ${dims.authorPt}pt;
        font-weight: bold;
        color: #1e293b;
        margin: 0 0 30pt 0;
    }
    .title-page .tp-pub {
        text-align: center;
        font-size: 9pt;
        color: #64748b;
        margin: 0;
        line-height: 1.35;
    }
    .copyright-page {
        padding-top: ${dims.copyrightTopPt}pt;
        font-size: 8.5pt;
        color: #334155;
        line-height: 1.35;
    }
    .copyright-page p { text-align: left; margin: 0 0 6pt 0; }
    .copyright-page .cp-title { font-weight: bold; font-size: 10pt; color: #0f172a; margin-bottom: 3pt; }
    .copyright-page .cp-sub { font-style: italic; margin-bottom: 8pt; }
    .copyright-page .cp-note { font-size: 8pt; color: #64748b; }
    .toc-title { text-align: center; }
    .toc-list { list-style: none; padding-left: 0; margin: 0; }
    .toc-list li {
        border-bottom: 0.5pt dotted #cbd5e1;
        padding: 2pt 0;
        margin: 0;
        text-align: left;
        font-size: ${Math.max(9, typo.basePt - 0.5)}pt;
        line-height: 1.25;
    }
    h1 {
        font-size: ${dims.h1Pt}pt;
        font-weight: bold;
        color: #0f172a;
        border-bottom: 0.75pt solid #cbd5e1;
        padding-bottom: 3pt;
        margin: 0 0 8pt 0;
        line-height: ${typo.h1LinePt}pt;
        page-break-after: avoid;
        break-after: avoid;
    }
    h2 {
        font-size: ${dims.h2Pt}pt;
        font-weight: bold;
        color: #1e293b;
        margin: 10pt 0 4pt 0;
        line-height: ${typo.h2LinePt}pt;
        page-break-after: avoid;
        break-after: avoid;
    }
    h3 {
        font-size: ${dims.h3Pt}pt;
        font-weight: bold;
        font-style: italic;
        color: #334155;
        margin: 7pt 0 3pt 0;
        line-height: ${typo.h3LinePt}pt;
        page-break-after: avoid;
        break-after: avoid;
    }
    h4 {
        font-size: ${typo.basePt}pt;
        font-weight: bold;
        margin: 6pt 0 2pt 0;
        line-height: ${typo.h4LinePt}pt;
        page-break-after: avoid;
        break-after: avoid;
    }
    p {
        text-align: justify;
        margin: 0 0 ${typo.paraBottomPt}pt 0;
        orphans: 2;
        widows: 2;
    }
    ul, ol { margin: 2pt 0 4.5pt 0; padding-left: 16pt; }
    li { margin: 0 0 ${typo.listItemBottomPt}pt 0; text-align: left; }
    li p { margin: 0; }
    li p + p { margin-top: 2pt; }
    blockquote {
        border-left: 2.5pt solid #3b82f6;
        background: #f8fafc;
        color: #334155;
        padding: 4pt 8pt;
        margin: 4pt 0 5pt 0;
        font-size: ${typo.boxFontPt}pt;
        line-height: ${typo.boxLinePt}pt;
        font-style: italic;
        break-inside: auto;
    }
    blockquote p:last-child, .callout-box p:last-child { margin-bottom: 0; }
    .callout-box {
        border-left: 2.5pt solid #2563eb;
        background: #eff6ff;
        color: #1e3a8a;
        padding: 4pt 8pt;
        margin: 4pt 0 5pt 0;
        font-size: ${typo.boxFontPt}pt;
        line-height: ${typo.boxLinePt}pt;
        break-inside: auto;
    }
    .callout-box.callout-case { border-left-color: #059669; background: #ecfdf5; color: #064e3b; }
    .callout-box.callout-warning { border-left-color: #d97706; background: #fffbeb; color: #78350f; }
    .verify-badge {
        background: #fef3c7;
        color: #92400e;
        padding: 1px 4px;
        border-radius: 3px;
        font-size: 8pt;
        font-weight: bold;
    }
    table {
        width: 100%;
        border-collapse: collapse;
        table-layout: auto;
        margin: 4pt 0 5pt 0;
        font-size: ${typo.tblFontPt}pt;
        line-height: ${typo.tblLinePt}pt;
        word-wrap: break-word;
    }
    thead { display: table-header-group; }
    tr { page-break-inside: auto; break-inside: auto; }
    th, td {
        border: 0.5pt solid #cbd5e1;
        padding: 3pt 4.5pt;
        text-align: left;
        vertical-align: top;
        word-wrap: break-word;
    }
    th { background: #f1f5f9; font-weight: bold; color: #0f172a; }
    img { max-width: 100%; height: auto; display: block; margin: 4pt auto; }
    pre {
        font-family: Consolas, 'Courier New', monospace;
        font-size: ${Math.max(8, typo.tblFontPt)}pt;
        background: #f8fafc;
        border: 0.5pt solid #cbd5e1;
        padding: 4pt 6pt;
        white-space: pre-wrap;
        word-wrap: break-word;
    }
    hr { border: none; border-top: 0.5pt solid #cbd5e1; margin: 6pt 0; }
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
            const typo = this.getWordTypography('Calibri', dims, 1.25);
            const ordered = this.ensureFinalOrder(project);
            let totalWords = 0;
            ordered.forEach(i => {
                const sec = this.resolveSectionObject(project, i);
                if (sec) totalWords += PENAAI_UTILS.countWords(PENAAI_UTILS.getSectionPlainText(sec));
            });
            const estPages = PENAAI_UTILS.estimatePages(totalWords, project.exportPrefs?.wordsPerPage || 275);
            const blurbSec = project.backMatter?.blurb;
            const blurbHtml = blurbSec && (blurbSec.content || blurbSec.htmlOverride)
                ? this.prepareWordSectionHtml(PENAAI_UTILS.getSectionHtml(blurbSec, { highlightVerify: false }), 'Calibri', dims, 1.25)
                : `<p style="${this.pStyle({ fontStack: typo.fontStack, sizePt: typo.basePt, linePt: typo.exactLinePt, bottomPt: 4 })}"><em>${PENAAI_UTILS.escapeHtml(bd.deskripsi || 'Lengkapi sinopsis buku di bagian Blurb Sampul Belakang.')}</em></p>`;
            const outlineHtml = project.outlineContent
                ? this.prepareWordSectionHtml(PENAAI_UTILS.renderMarkdown(project.outlineContent, { highlightVerify: false }), 'Calibri', dims, 1.25)
                : `<p style="${this.pStyle({ fontStack: typo.fontStack, sizePt: typo.basePt, linePt: typo.exactLinePt, bottomPt: 4 })}"><em>Kerangka belum dibuat.</em></p>`;
            const firstChap = project.chapters.find(c => c && (c.content || c.htmlOverride));
            const sampleHtml = firstChap
                ? this.prepareWordSectionHtml(PENAAI_UTILS.getSectionHtml(firstChap, { highlightVerify: false }), 'Calibri', dims, 1.25)
                : `<p style="${this.pStyle({ fontStack: typo.fontStack, sizePt: typo.basePt, linePt: typo.exactLinePt, bottomPt: 4 })}"><em>Belum ada bab sampel tertulis.</em></p>`;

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
    @page { size: 21.0cm 29.7cm; margin: 2.0cm; mso-page-orientation: portrait; }
    @page WordSection1 { size: 21.0cm 29.7cm; margin: 2.0cm; }
    div.WordSection1 { page: WordSection1; }
    body { font-family: ${typo.fontStack}; font-size: ${typo.basePt}pt; line-height: ${typo.exactLinePt}pt; mso-line-height-rule: exactly; color: #1f2937; margin: 0; }
    h1 { font-size: 17pt; line-height: 21pt; mso-line-height-rule: at-least; color: #1e3a8a; border-bottom: 1.5pt solid #2563eb; padding-bottom: 3pt; margin-top: 0pt; margin-bottom: 8pt; mso-margin-top-alt: 0pt; mso-margin-bottom-alt: 8pt; page-break-after: avoid; }
    h2 { font-size: 12.5pt; line-height: 16pt; mso-line-height-rule: at-least; color: #1e293b; margin-top: 11pt; margin-bottom: 4pt; mso-margin-top-alt: 11pt; mso-margin-bottom-alt: 4pt; page-break-after: avoid; }
    p { margin-top: 0pt; margin-bottom: 4.5pt; mso-margin-top-alt: 0pt; mso-margin-bottom-alt: 4.5pt; text-align: justify; line-height: ${typo.exactLinePt}pt; mso-line-height-rule: exactly; }
    table { width: 100%; border-collapse: collapse; table-layout: auto; mso-table-lspace: 0pt; mso-table-rspace: 0pt; margin-top: 4pt; margin-bottom: 6pt; mso-margin-top-alt: 4pt; mso-margin-bottom-alt: 6pt; font-size: ${typo.tblFontPt}pt; line-height: ${typo.tblLinePt}pt; mso-line-height-rule: at-least; word-wrap: break-word; }
    th, td { border: 0.5pt solid #cbd5e1; padding: 3.5pt 5.5pt; text-align: left; vertical-align: top; word-wrap: break-word; }
    th { background: #eff6ff; font-weight: bold; color: #0f172a; }
</style>
</head>
<body>
<div class="WordSection1">
    <p style="${this.pStyle({ fontStack: typo.fontStack, sizePt: 8.5, linePt: 11, lineRule: 'at-least', bottomPt: 3, align: 'left', extra: 'color:#64748b; text-transform:uppercase; letter-spacing:1.5pt;' })}">PROPOSAL PENERBITAN BUKU NONFIKSI</p>
    <h1 style="${this.pStyle({ fontStack: typo.fontStack, sizePt: 17, linePt: 21, lineRule: 'at-least', bottomPt: 6, align: 'left', extra: 'font-weight:bold; color:#1e3a8a; border-bottom:1.5pt solid #2563eb; padding-bottom:3pt; page-break-after:avoid;' })}">${PENAAI_UTILS.escapeHtml(bd.judul || 'Judul Buku')}</h1>
    ${bd.subjudul ? `<p style="${this.pStyle({ fontStack: typo.fontStack, sizePt: 12, linePt: 15.5, lineRule: 'at-least', bottomPt: 8, align: 'left', extra: 'font-style:italic; color:#334155;' })}">${PENAAI_UTILS.escapeHtml(bd.subjudul)}</p>` : ''}

    <h2>1. Identitas &amp; Spesifikasi Naskah</h2>
    <table border="1" cellspacing="0" cellpadding="4" width="100%">
        <tr style="page-break-inside:avoid;"><th width="32%">Judul / Subjudul</th><td>${PENAAI_UTILS.escapeHtml(bd.judul || '-')} ${bd.subjudul ? '— ' + PENAAI_UTILS.escapeHtml(bd.subjudul) : ''}</td></tr>
        <tr style="page-break-inside:avoid;"><th>Nama Penulis</th><td>${PENAAI_UTILS.escapeHtml(bd.penulis || '-')}</td></tr>
        <tr style="page-break-inside:avoid;"><th>Kategori / Tema</th><td>${PENAAI_UTILS.escapeHtml(bd.kategori || '-')} / ${PENAAI_UTILS.escapeHtml(bd.tema || '-')}</td></tr>
        <tr style="page-break-inside:avoid;"><th>Target Pembaca</th><td>${PENAAI_UTILS.escapeHtml(bd.targetPembaca || '-')}</td></tr>
        <tr style="page-break-inside:avoid;"><th>Gaya &amp; Kedalaman</th><td>${PENAAI_UTILS.escapeHtml(bd.gayaPenulisan || '-')} | ${PENAAI_UTILS.escapeHtml(bd.sudutPandang || '-')} | ${PENAAI_UTILS.escapeHtml(bd.kedalaman || '-')}</td></tr>
        <tr style="page-break-inside:avoid;"><th>Target Jumlah Bab / Halaman</th><td>${PENAAI_UTILS.escapeHtml(bd.estimasiBab)} bab / ± ${PENAAI_UTILS.escapeHtml(bd.estimasiHalaman)} halaman (${PENAAI_UTILS.escapeHtml(project.exportPrefs?.paperSize || 'A5')})</td></tr>
        <tr style="page-break-inside:avoid;"><th>Progres Naskah Saat Ini</th><td>${totalWords.toLocaleString('id-ID')} kata (± ${estPages} halaman buku)</td></tr>
    </table>

    <h2>2. Deskripsi &amp; Tujuan Transformasi Buku</h2>
    <p>${PENAAI_UTILS.escapeHtml(bd.deskripsi || '-')}</p>
    <p><strong>Tujuan Utama:</strong> ${PENAAI_UTILS.escapeHtml(bd.tujuan || '-')}</p>

    <h2>3. Nilai Pembeda (Unique Selling Proposition / USP)</h2>
    <p>${PENAAI_UTILS.escapeHtml(bd.usp || 'Lengkapi keunggulan unik buku ini dibanding buku kompetitor di pasaran.')}</p>

    <h2>4. Sinopsis / Blurb Sampul Belakang</h2>
    ${blurbHtml}

    <h2>5. Analisis Kompetitor (Template Lengkapi Penulis)</h2>
    <table border="1" cellspacing="0" cellpadding="4" width="100%">
        <tr style="page-break-inside:avoid;"><th width="34%">Judul Buku Pembanding</th><th width="33%">Kelebihan Buku Pembanding</th><th width="33%">Celah yang Diisi Buku Ini</th></tr>
        <tr><td>[Buku Kompetitor 1]</td><td>[Kelebihan]</td><td>[Nilai beda Anda]</td></tr>
        <tr><td>[Buku Kompetitor 2]</td><td>[Kelebihan]</td><td>[Nilai beda Anda]</td></tr>
    </table>

    <h2>6. Profil Penulis &amp; Rencana Promosi</h2>
    <p>${PENAAI_UTILS.escapeHtml(bd.bioPenulis || 'Lengkapi biografi singkat, kredibilitas, pengalaman, dan basis pembaca/komunitas penulis.')}</p>

    <h2 style="page-break-before:always; break-before:page; margin-top:0pt; mso-margin-top-alt:0pt; margin-bottom:5pt; mso-margin-bottom-alt:5pt; page-break-after:avoid;">7. Kerangka Lengkap / Daftar Isi</h2>
    ${outlineHtml}

    <h2 style="page-break-before:always; break-before:page; margin-top:0pt; mso-margin-top-alt:0pt; margin-bottom:5pt; mso-margin-bottom-alt:5pt; page-break-after:avoid;">8. Contoh Sampel Naskah</h2>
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
