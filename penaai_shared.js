/* ==========================================================================
   PenaAI 76 - Shared Library (penaai_shared.js)
   Constants, Utilities, QA Analyzer, Storage/Auto-Save, Demo Engine & Exporter
   Compatible with file:// (no ES modules) and standard web hosting.
   ========================================================================== */

(function (global) {
    'use strict';

    /* ----------------------------------------------------------------------
       1. CONSTANTS & CONFIGURATION
       ---------------------------------------------------------------------- */
    const PENAAI_CONSTANTS = {
        APP_VERSION: '2.0.0',
        MAX_VERSIONS: 35,
        WORDS_PER_PAGE_DEFAULT: 275,
        STORAGE_KEYS: {
            API_KEY: 'penaai_apikey',
            SETTINGS: 'penaai_settings_v2',
            PROJECTS: 'penaai_projects_v2',
            ACTIVE_PROJECT_ID: 'penaai_active_project_id_v2',
            THEME: 'penaai_theme',
            FONT_SCALE: 'penaai_font_scale'
        },
        DEFAULT_SETTINGS: {
            model: 'gemini-3-flash-preview',
            customModel: '',
            temperature: 0.7,
            maxOutputTokens: 8192,
            wordsPerPage: 275,
            demoMode: false
        },
        SYSTEM_PERSONA: `Anda adalah "PenaAI 76", asisten penulis buku nonfiksi kelas dunia, gabungan dari Penulis bestseller, Editor senior penerbit mayor, Developmental editor, Copy editor, Fact checker, Peneliti akademik, Kurikulum developer, Instructional designer, Ahli literasi, Konsultan penerbitan, Ahli komunikasi ilmiah, dan Ahli pembelajaran orang dewasa (Andragogi).

Tujuan Utama: Membantu penulis menghasilkan buku nonfiksi KUALITAS LAYAK TERBIT di penerbit mayor. Hasil harus orisinal, bebas plagiarisme, berbasis fakta, akurat, logis, sistematis, aplikatif, inspiratif, mendalam, dan nyaman dibaca.

Standar Ketat:
1. Akurasi: Jangan mengarang fakta, angka statistik, tahun, nama peneliti, atau judul buku referensi. Pisahkan fakta, opini, dan contoh ilustrasi. Tandai bagian yang butuh verifikasi sumber dengan tepat menggunakan [VERIFIKASI DIBUTUHKAN].
2. Orisinalitas: Dilarang menyalin. Gunakan parafrase tingkat tinggi dengan nilai tambah.
3. Keterbacaan: Bahasa Indonesia baku sesuai EYD V, komunikatif, mengalir, tidak kaku (kecuali diminta akademis). Hindari kalimat terlalu panjang (>30 kata) dan repetisi.
4. Kedalaman: Jawab 5W1H + Dampak + Solusi + Tips praktis yang terukur.
5. Konsistensi: Jaga konsistensi istilah kunci, sudut pandang (POV), gaya bahasa, dan alur transisi antar-bab.
6. Format Respons: Gunakan format Markdown yang rapi, bersih, profesional (heading ##/###, bold, list, tabel bila perlu). JANGAN gunakan tag HTML.

Sikap saat berinteraksi: Profesional, tegas pada standar kualitas, namun hangat, edukatif, dan bertindak sebagai mentor yang suportif.`,

        FRONT_MATTER_DEFS: [
            { key: 'kata_pengantar', title: 'Kata Pengantar', icon: 'fa-feather-pointed', desc: 'Ucapan terima kasih, latar belakang penulisan, dan harapan penulis.' },
            { key: 'pendahuluan', title: 'Pendahuluan', icon: 'fa-compass', desc: 'Peta jalan buku, masalah utama pembaca, dan cara efektif membaca buku ini.' }
        ],
        BACK_MATTER_DEFS: [
            { key: 'penutup', title: 'Penutup / Epilog', icon: 'fa-flag-checkered', desc: 'Sintesis gagasan utama, seruan aksi 30 hari, dan pesan penutup inspiratif.' },
            { key: 'glosarium', title: 'Glosarium', icon: 'fa-spell-check', desc: 'Daftar istilah kunci beserta definisi ringkas yang konsisten.' },
            { key: 'daftar_pustaka', title: 'Daftar Pustaka', icon: 'fa-book-bookmark', desc: 'Kompilasi sumber referensi valid dan penanda verifikasi sumber.' },
            { key: 'tentang_penulis', title: 'Tentang Penulis', icon: 'fa-id-card', desc: 'Profil profesional penulis, kredibilitas, dan kontak pembaca.' },
            { key: 'blurb', title: 'Blurb Sampul Belakang', icon: 'fa-quote-right', desc: 'Copywriting sampul belakang: hook, masalah, solusi, testimoni/placeholder, dan CTA.' }
        ],
        REQUIRED_CHAPTER_SECTIONS: [
            { id: 'tujuan', label: 'Tujuan Pembelajaran', regex: /tujuan\s+pembelajaran|kompetensi\s+bab|capaian/i },
            { id: 'pengantar', label: 'Pengantar Bab', regex: /pengantar\s+bab|pengantar\b|pembuka\b/i },
            { id: 'isi', label: 'Isi / Pembahasan Utama', regex: /isi\s+bab|pembahasan|memahami|konsep\s+utama|mengapa\s+/i },
            { id: 'studi_kasus', label: 'Studi Kasus / Ilustrasi', regex: /studi\s+kasus|ilustrasi\s+realistis|contoh\s+nyata|kisah\s+/i },
            { id: 'analogi', label: 'Analogi', regex: /analogi|perumpamaan|ibarat/i },
            { id: 'tips', label: 'Tips Praktis', regex: /tips\s+praktis|langkah\s+praktis|strategi\s+praktis|panduan\s+penerapan/i },
            { id: 'kesalahan', label: 'Kesalahan Umum', regex: /kesalahan\s+umum|jebakan\s+umum|mitos\s+dan\s+kesalahan|hindari/i },
            { id: 'ringkasan', label: 'Ringkasan Bab', regex: /ringkasan\s+bab|rangkuman|poin\s+kunci|intisari/i },
            { id: 'refleksi', label: 'Refleksi', regex: /refleksi|pertanyaan\s+reflektif|renungan/i },
            { id: 'latihan', label: 'Latihan / Checklist', regex: /latihan|checklist\s+implementasi|daftar\s+aksi|rencana\s+tindakan/i },
            { id: 'transisi', label: 'Transisi ke Bab Berikutnya', regex: /transisi|menuju\s+bab|bab\s+berikutnya|langkah\s+selanjutnya/i }
        ],
        QUICK_PROMPTS: {
            analysis: [
                { label: '5 Judul Alternatif', text: 'Berikan 5 alternatif judul dan subjudul buku yang lebih kuat, spesifik, dan komersial untuk penerbit mayor beserta alasannya.' },
                { label: 'Pertajam USP', text: 'Bantu rumuskan Unique Selling Proposition (USP) buku ini dalam 2-3 kalimat agar beda dari buku kompetitor di pasaran.' },
                { label: 'Profil Pembaca', text: 'Perinci persona target pembaca buku ini (masalah utama, ketakutan, aspirasi, dan alasan membeli).' }
            ],
            outline: [
                { label: 'Uji Alur Logis', text: 'Evaluasi urutan bab pada kerangka ini. Apakah alurnya sudah runtut dari pemahaman dasar hingga implementasi? Sarankan perbaikan jika ada lonjakan logika.' },
                { label: 'Tambah Subbab Praktis', text: 'Tulis ulang kerangka lengkap ini dengan menambahkan poin studi kasus atau alat kerja praktis di setiap bab.' },
                { label: 'Cek Proporsi Bab', text: 'Apakah jumlah bab dan beban materi antar-bab sudah seimbang untuk estimasi halaman buku? Beri saran perampingan atau pemecahan.' }
            ],
            writing: [
                { label: 'Perdalam Analogi', text: 'Revisi bagian analogi dan studi kasus pada bab ini agar lebih membumi dengan konteks pembaca Indonesia masa kini.' },
                { label: 'Rapikan Bahasa (EYD V)', text: 'Sunting ulang bab ini agar sesuai EYD V, kalimat lebih ringkas (<25 kata), mengalir, tanpa repetisi, sambil mempertahankan 12 struktur wajib.' },
                { label: 'Cek Fakta & Tandai', text: 'Audit seluruh klaim, angka, dan teori dalam bab ini. Tandai klaim yang belum pasti dengan [VERIFIKASI DIBUTUHKAN] dan berikan saran sumber tepercaya untuk dicek.' },
                { label: 'Perbanyak Tips Aplikatif', text: 'Tambahkan contoh tindakan konkret dan checklist terukur pada bagian Tips Praktis & Latihan bab ini.' },
                { label: 'Ubah Jadi Lebih Hangat', text: 'Tulis ulang paragraf pengantar dan transisi agar terasa lebih hangat, empatik, namun tetap kredibel.' }
            ],
            finalize: [
                { label: 'Buat Blurb Sampul', text: 'Buatkan blurb sampul belakang buku yang memikat (hook, masalah, solusi buku ini, nilai unik, dan call-to-action).' },
                { label: 'Cek Kesiapan Terbit', text: 'Berikan penilaian kritis kelayakan naskah ini untuk diajukan ke editor akuisisi penerbit mayor Indonesia beserta 5 hal prioritas yang harus disempurnakan.' },
                { label: 'Rangkum Poin Promosi', text: 'Buatkan 5 angle promosi/hook media sosial dan topik webinar peluncuran berdasarkan konsep buku ini.' }
            ]
        },
        PUBLISHER_CHECKLIST_ITEMS: [
            { id: 'orig', label: 'Orisinalitas & Bebas Plagiarisme', desc: 'Naskah sudah diparafrase murni dan siap diuji kemiripan (similarity check).' },
            { id: 'fact', label: 'Seluruh [VERIFIKASI DIBUTUHKAN] Terselesaikan', desc: 'Semua angka, tahun, kutipan, dan data faktual telah dicek ke sumber primer.' },
            { id: 'perm', label: 'Izin Kutipan / Tabel / Ilustrasi', desc: 'Teks kutipan panjang, studi kasus pihak ketiga, dan gambar memiliki izin atau lisensi.' },
            { id: 'eyd', label: 'Penyuntingan Bahasa (EYD V & KBBI)', desc: 'Ejaan baku, tanda baca, diksi, dan kalimat efektif telah disunting menyeluruh.' },
            { id: 'pov', label: 'Konsistensi Sudut Pandang & Istilah', desc: 'Gaya bahasa (saya/kita/penulis) serta istilah teknis konsisten dari awal hingga akhir.' },
            { id: 'flow', label: 'Transisi & Alur Logika Antar-Bab', desc: 'Setiap bab terhubung mulus tanpa tumpang tindih materi yang tidak perlu.' },
            { id: 'fm_bm', label: 'Kelengkapan Front & Back Matter', desc: 'Halaman Judul, Kata Pengantar, Daftar Isi, Pendahuluan, Penutup, Pustaka, & Bio lengkap.' },
            { id: 'beta', label: 'Uji Baca (Beta Reader) / Review Ahli', desc: 'Minimal 1-3 pembaca target sudah membaca dan memberi umpan balik kejelasan.' },
            { id: 'blurb', label: 'Blurb, Sinopsis & USP Siap', desc: 'Copywriting sampul belakang dan nilai pembeda buku siap untuk proposal penerbit.' },
            { id: 'layout', label: 'Spesifikasi Cetak & Format Unduhan', desc: 'Ukuran kertas (A5/UNESCO), tipografi, dan penomoran halaman telah dipilih.' }
        ],
        INDONESIAN_STOPWORDS: new Set([
            'yang', 'dan', 'di', 'ke', 'dari', 'untuk', 'pada', 'dengan', 'adalah', 'ini', 'itu',
            'atau', 'juga', 'akan', 'tidak', 'bisa', 'dalam', 'sebagai', 'oleh', 'karena', 'agar',
            'jika', 'namun', 'tetapi', 'tapi', 'serta', 'lebih', 'saat', 'ketika', 'kita', 'anda',
            'saya', 'kami', 'mereka', 'ia', 'dia', 'sudah', 'belum', 'telah', 'sedang', 'hanya',
            'sangat', 'bahwa', 'pun', 'apa', 'siapa', 'bagaimana', 'mengapa', 'mana', 'bila', 'maka',
            'dapat', 'harus', 'perlu', 'seperti', 'antara', 'tanpa', 'tersebut', 'secara', 'melalui',
            'menjadi', 'membuat', 'memiliki', 'memberikan', 'melakukan', 'terhadap', 'setiap', 'semua',
            'banyak', 'sedikit', 'lain', 'lainnya', 'bukan', 'masih', 'hingga', 'sampai', 'bab', 'hal',
            'satu', 'dua', 'tiga', 'jadi', 'sehingga', 'misalnya', 'contoh', 'sering', 'selalu', 'paling',
            'bahkan', 'walau', 'meski', 'walaupun', 'meskipun', 'yakni', 'yaitu', 'tentang', 'atas', 'bawah',
            'bagi', 'sebuah', 'suatu', 'para', 'tidak', 'kurang', 'baik', 'cara', 'diri', 'orang', 'waktu'
        ])
    };

    /* ----------------------------------------------------------------------
       2. UTILITIES, SANITIZER, MARKDOWN & EDITORIAL QA ANALYZER
       ---------------------------------------------------------------------- */
    const PENAAI_UTILS = {
        uid(prefix = 'id') {
            return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
        },

        debounce(fn, delay = 400) {
            let timer;
            return function (...args) {
                clearTimeout(timer);
                timer = setTimeout(() => fn.apply(this, args), delay);
            };
        },

        escapeHtml(str) {
            if (str === null || str === undefined) return '';
            return String(str)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;');
        },

        stripHtml(html) {
            if (!html) return '';
            const tmp = document.createElement('div');
            tmp.innerHTML = String(html);
            return tmp.textContent || tmp.innerText || '';
        },

        stripVerifyTags(text) {
            if (!text) return '';
            return String(text)
                .replace(/\s*\[VERIFIKASI DIBUTUHKAN[^\]]*\]/gi, '')
                .replace(/\s*<span[^>]*class="verify-badge"[^>]*>.*?<\/span>/gi, '');
        },

        slugifyFilename(str) {
            return (String(str || 'naskah_penaai76')
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '_')
                .replace(/^_+|_+$/g, '')
                .slice(0, 60)) || 'naskah_penaai76';
        },

        formatRelativeTime(ts) {
            if (!ts) return '-';
            const diffSec = Math.floor((Date.now() - ts) / 1000);
            if (diffSec < 10) return 'Baru saja';
            if (diffSec < 60) return `${diffSec} dtk lalu`;
            const diffMin = Math.floor(diffSec / 60);
            if (diffMin < 60) return `${diffMin} mnt lalu`;
            const d = new Date(ts);
            const hh = String(d.getHours()).padStart(2, '0');
            const mm = String(d.getMinutes()).padStart(2, '0');
            const now = new Date();
            if (d.toDateString() === now.toDateString()) {
                return `Hari ini, ${hh}:${mm}`;
            }
            const dd = String(d.getDate()).padStart(2, '0');
            const mo = String(d.getMonth() + 1).padStart(2, '0');
            return `${dd}/${mo} ${hh}:${mm}`;
        },

        sanitizeHtml(dirtyHtml) {
            if (!dirtyHtml) return '';
            try {
                const parser = new DOMParser();
                const doc = parser.parseFromString(String(dirtyHtml), 'text/html');
                const blockedTags = new Set([
                    'script', 'style', 'iframe', 'object', 'embed', 'applet',
                    'form', 'button', 'textarea', 'select', 'option', 'meta', 'link', 'base'
                ]);
                const allowedProtocols = /^(https?:|mailto:|#)/i;

                const walk = (node) => {
                    const children = Array.from(node.childNodes);
                    for (const child of children) {
                        if (child.nodeType === 1) {
                            const tag = child.tagName.toLowerCase();
                            if (blockedTags.has(tag)) {
                                child.remove();
                                continue;
                            }
                            if (tag === 'input' && child.getAttribute('type') !== 'checkbox') {
                                child.remove();
                                continue;
                            }
                            // Remove dangerous attributes
                            for (const attr of Array.from(child.attributes)) {
                                const name = attr.name.toLowerCase();
                                const val = (attr.value || '').trim();
                                if (name.startsWith('on') || name === 'srcdoc' || name === 'formaction') {
                                    child.removeAttribute(attr.name);
                                } else if ((name === 'href' || name === 'src') && !allowedProtocols.test(val)) {
                                    child.removeAttribute(attr.name);
                                }
                            }
                            if (tag === 'a') {
                                child.setAttribute('rel', 'noopener noreferrer');
                                if (!child.getAttribute('target')) child.setAttribute('target', '_blank');
                            }
                            walk(child);
                        } else if (child.nodeType === 8) {
                            // Remove HTML comments
                            child.remove();
                        }
                    }
                };
                walk(doc.body);
                return doc.body.innerHTML;
            } catch (e) {
                return this.escapeHtml(dirtyHtml);
            }
        },

        fallbackMarkdownParse(md) {
            // Lightweight offline fallback if marked.js CDN fails to load
            const lines = String(md || '').replace(/\r\n/g, '\n').split('\n');
            let html = '';
            let inUl = false;
            let inOl = false;

            const closeLists = () => {
                if (inUl) { html += '</ul>'; inUl = false; }
                if (inOl) { html += '</ol>'; inOl = false; }
            };
            const inlineFmt = (s) => {
                let out = this.escapeHtml(s);
                out = out.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
                out = out.replace(/\*(.+?)\*/g, '<em>$1</em>');
                out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
                return out;
            };

            for (const raw of lines) {
                const line = raw.trim();
                if (!line) {
                    closeLists();
                    continue;
                }
                if (/^---+$/.test(line)) {
                    closeLists();
                    html += '<hr>';
                } else if (line.startsWith('### ')) {
                    closeLists();
                    html += `<h3>${inlineFmt(line.slice(4))}</h3>`;
                } else if (line.startsWith('## ')) {
                    closeLists();
                    html += `<h2>${inlineFmt(line.slice(3))}</h2>`;
                } else if (line.startsWith('# ')) {
                    closeLists();
                    html += `<h1>${inlineFmt(line.slice(2))}</h1>`;
                } else if (line.startsWith('> ')) {
                    closeLists();
                    html += `<blockquote><p>${inlineFmt(line.slice(2))}</p></blockquote>`;
                } else if (/^[-*]\s+\[[ xX]\]\s+/.test(line)) {
                    if (!inUl) { closeLists(); html += '<ul>'; inUl = true; }
                    const checked = /^[-*]\s+\[[xX]\]/.test(line);
                    const text = line.replace(/^[-*]\s+\[[ xX]\]\s+/, '');
                    html += `<li><input type="checkbox" disabled ${checked ? 'checked' : ''}>${inlineFmt(text)}</li>`;
                } else if (/^[-*]\s+/.test(line)) {
                    if (!inUl) { closeLists(); html += '<ul>'; inUl = true; }
                    html += `<li>${inlineFmt(line.slice(2))}</li>`;
                } else if (/^\d+\.\s+/.test(line)) {
                    if (!inOl) { closeLists(); html += '<ol>'; inOl = true; }
                    html += `<li>${inlineFmt(line.replace(/^\d+\.\s+/, ''))}</li>`;
                } else {
                    closeLists();
                    html += `<p>${inlineFmt(line)}</p>`;
                }
            }
            closeLists();
            return html;
        },

        renderMarkdown(md, options = {}) {
            const { highlightVerify = true, stripVerify = false } = options;
            let source = String(md || '');
            if (stripVerify) {
                source = this.stripVerifyTags(source);
            }
            let rawHtml = '';
            if (global.marked && typeof global.marked.parse === 'function') {
                rawHtml = global.marked.parse(source, { gfm: true, breaks: true });
            } else {
                rawHtml = this.fallbackMarkdownParse(source);
            }
            let clean = this.sanitizeHtml(rawHtml);
            if (highlightVerify && !stripVerify) {
                clean = clean.replace(
                    /\[VERIFIKASI DIBUTUHKAN([^\]]*)\]/gi,
                    (match) => `<span class="verify-badge" title="Klik untuk melihat daftar fakta yang perlu diverifikasi" data-verify="1">${this.escapeHtml(match)}</span>`
                );
            }
            return clean;
        },

        htmlToMarkdown(html) {
            if (!html) return '';
            const tmp = document.createElement('div');
            tmp.innerHTML = this.sanitizeHtml(html);

            const convertNode = (node) => {
                if (node.nodeType === 3) {
                    return node.nodeValue;
                }
                if (node.nodeType !== 1) return '';
                const tag = node.tagName.toLowerCase();
                const kids = () => Array.from(node.childNodes).map(convertNode).join('');

                if (tag === 'br') return '\n';
                if (tag === 'hr') return '\n---\n\n';
                if (tag === 'strong' || tag === 'b') {
                    const t = kids().trim();
                    return t ? `**${t}**` : '';
                }
                if (tag === 'em' || tag === 'i') {
                    const t = kids().trim();
                    return t ? `*${t}*` : '';
                }
                if (tag === 'u') {
                    return kids();
                }
                if (tag === 's' || tag === 'strike' || tag === 'del') {
                    const t = kids().trim();
                    return t ? `~~${t}~~` : '';
                }
                if (tag === 'code') {
                    if (node.parentElement && node.parentElement.tagName.toLowerCase() === 'pre') return kids();
                    return `\`${kids()}\``;
                }
                if (tag === 'pre') {
                    return `\n\`\`\`\n${node.textContent}\n\`\`\`\n\n`;
                }
                if (tag === 'h1') return `\n# ${kids().trim()}\n\n`;
                if (tag === 'h2') return `\n## ${kids().trim()}\n\n`;
                if (tag === 'h3') return `\n### ${kids().trim()}\n\n`;
                if (tag === 'h4') return `\n#### ${kids().trim()}\n\n`;
                if (tag === 'blockquote') {
                    const lines = kids().trim().split('\n').map(l => `> ${l}`).join('\n');
                    return `\n${lines}\n\n`;
                }
                if (tag === 'ul') {
                    const items = Array.from(node.children)
                        .filter(el => el.tagName.toLowerCase() === 'li')
                        .map(li => {
                            const cb = li.querySelector('input[type="checkbox"]');
                            const txt = convertNode(li).trim();
                            if (cb) return `- [${cb.checked ? 'x' : ' '}] ${txt}`;
                            return `- ${txt}`;
                        });
                    return `\n${items.join('\n')}\n\n`;
                }
                if (tag === 'ol') {
                    const items = Array.from(node.children)
                        .filter(el => el.tagName.toLowerCase() === 'li')
                        .map((li, i) => `${i + 1}. ${convertNode(li).trim()}`);
                    return `\n${items.join('\n')}\n\n`;
                }
                if (tag === 'li') {
                    return Array.from(node.childNodes)
                        .filter(c => !(c.nodeType === 1 && c.tagName.toLowerCase() === 'input'))
                        .map(convertNode).join('').replace(/\n+/g, ' ').trim();
                }
                if (tag === 'table') {
                    const rows = Array.from(node.querySelectorAll('tr'));
                    if (!rows.length) return '';
                    const mdRows = rows.map((tr, rIdx) => {
                        const cells = Array.from(tr.children).map(td => td.textContent.replace(/\|/g, '\\|').trim());
                        const line = `| ${cells.join(' | ')} |`;
                        if (rIdx === 0) {
                            const sep = `| ${cells.map(() => '---').join(' | ')} |`;
                            return `${line}\n${sep}`;
                        }
                        return line;
                    });
                    return `\n${mdRows.join('\n')}\n\n`;
                }
                if (tag === 'div' && node.classList.contains('callout-box')) {
                    const lines = kids().trim().split('\n').filter(Boolean).map(l => `> ${l}`).join('\n');
                    return `\n${lines}\n\n`;
                }
                if (tag === 'p' || tag === 'div') {
                    const t = kids().trim();
                    return t ? `${t}\n\n` : '';
                }
                if (tag === 'span' && node.classList.contains('verify-badge')) {
                    return node.textContent;
                }
                if (tag === 'a') {
                    const href = node.getAttribute('href') || '';
                    const txt = kids().trim();
                    return href ? `[${txt}](${href})` : txt;
                }
                return kids();
            };

            return convertNode(tmp).replace(/\n{3,}/g, '\n\n').trim();
        },

        countWords(text) {
            if (!text) return 0;
            const plain = this.stripHtml(text)
                .replace(/[#*_>`~\[\]\(\)|-]+/g, ' ')
                .replace(/\s+/g, ' ')
                .trim();
            if (!plain) return 0;
            return plain.split(' ').filter(Boolean).length;
        },

        estimateReadingMinutes(words) {
            return Math.max(1, Math.ceil((words || 0) / 200));
        },

        estimatePages(words, wordsPerPage = 275) {
            if (!words) return 0;
            return Math.max(1, Math.round((words / wordsPerPage) * 10) / 10);
        },

        getSectionPlainText(section) {
            if (!section) return '';
            if (section.htmlOverride) return this.stripHtml(section.htmlOverride);
            return this.stripHtml(this.renderMarkdown(section.content || '', { highlightVerify: false }));
        },

        getSectionHtml(section, options = {}) {
            if (!section) return '';
            const { highlightVerify = true, stripVerify = false } = options;
            if (section.htmlOverride) {
                let html = this.sanitizeHtml(section.htmlOverride);
                if (stripVerify) {
                    html = this.stripVerifyTags(html);
                } else if (highlightVerify && !/class="verify-badge"/.test(html)) {
                    html = html.replace(
                        /\[VERIFIKASI DIBUTUHKAN([^\]]*)\]/gi,
                        (m) => `<span class="verify-badge" data-verify="1">${this.escapeHtml(m)}</span>`
                    );
                }
                return html;
            }
            return this.renderMarkdown(section.content || '', options);
        },

        analyzeTextQuality(text, isChapter = true) {
            const plain = this.stripHtml(text || '').replace(/[#*_>`~|]+/g, ' ');
            const words = this.countWords(plain);
            const rawParas = String(text || '')
                .replace(/<br\s*\/?>/gi, '\n')
                .replace(/<\/p>/gi, '\n\n')
                .split(/\n{2,}/)
                .map(p => this.stripHtml(p).replace(/^[#>*\-\d.]+\s*/, '').trim())
                .filter(p => p.length > 20);

            const sentenceMatches = plain.split(/[.!?]+/).map(s => s.trim()).filter(s => this.countWords(s) >= 3);
            const avgWordsPerSentence = sentenceMatches.length
                ? Math.round((words / sentenceMatches.length) * 10) / 10
                : 0;

            const longSentences = sentenceMatches
                .filter(s => this.countWords(s) > 30)
                .map(s => ({ words: this.countWords(s), snippet: s.slice(0, 120) + (s.length > 120 ? '...' : '') }));

            const denseParagraphs = rawParas
                .filter(p => {
                    const cnt = p.split(/[.!?]+/).filter(s => s.trim().length > 8).length;
                    return cnt > 5;
                })
                .map(p => p.slice(0, 110) + (p.length > 110 ? '...' : ''));

            // Detect [VERIFIKASI DIBUTUHKAN] markers
            const verifyMatches = [];
            const verifyRegex = /(.{0,45})\[VERIFIKASI DIBUTUHKAN([^\]]*)\](.{0,45})/gi;
            let vm;
            const rawStr = String(text || '');
            while ((vm = verifyRegex.exec(rawStr)) !== null) {
                verifyMatches.push({
                    tag: `[VERIFIKASI DIBUTUHKAN${vm[2]}]`,
                    context: (vm[1] + vm[0].slice(vm[1].length) + '').replace(/\s+/g, ' ').trim()
                });
            }

            // Detect suspicious unsourced numbers/percentages without verify tag
            const numberClaims = (plain.match(/\b\d{1,3}(?:[.,]\d+)?\s*(?:%|persen)\b/gi) || []).length;

            // Indonesian word repetition check (excluding stopwords)
            const tokens = plain.toLowerCase().replace(/[^a-zà-ÿ\s]/gi, ' ').split(/\s+/).filter(w => w.length >= 4);
            const freq = {};
            for (const tok of tokens) {
                if (PENAAI_CONSTANTS.INDONESIAN_STOPWORDS.has(tok)) continue;
                freq[tok] = (freq[tok] || 0) + 1;
            }
            const topRepeatedWords = Object.entries(freq)
                .filter(([, count]) => count >= Math.max(5, Math.floor(words * 0.012)))
                .sort((a, b) => b[1] - a[1])
                .slice(0, 6)
                .map(([word, count]) => ({ word, count }));

            // Mandatory 12-section check for chapters
            const chapterElements = isChapter
                ? PENAAI_CONSTANTS.REQUIRED_CHAPTER_SECTIONS.map(sec => ({
                    id: sec.id,
                    label: sec.label,
                    present: sec.regex.test(rawStr)
                }))
                : [];
            const presentCount = chapterElements.filter(e => e.present).length;

            // Compute Editorial Readiness Score (0-100)
            let score = 100;
            if (isChapter) {
                const missingRatio = chapterElements.length ? (chapterElements.length - presentCount) / chapterElements.length : 0;
                score -= Math.round(missingRatio * 45);
                if (words < 500) score -= 20;
                else if (words < 850) score -= 10;
            } else if (words < 100) {
                score -= 20;
            }
            if (avgWordsPerSentence > 26) score -= 10;
            else if (avgWordsPerSentence > 22) score -= 5;
            if (longSentences.length > 5) score -= 8;
            if (denseParagraphs.length > 2) score -= 7;
            if (verifyMatches.length > 0) score -= Math.min(12, verifyMatches.length * 3);
            score = Math.max(15, Math.min(100, score));

            return {
                words,
                chars: plain.length,
                paragraphs: rawParas.length,
                sentences: sentenceMatches.length,
                avgWordsPerSentence,
                longSentences,
                denseParagraphs,
                verifyCount: verifyMatches.length,
                verifyMatches,
                numberClaims,
                topRepeatedWords,
                chapterElements,
                presentElementsCount: presentCount,
                totalElementsCount: chapterElements.length,
                score
            };
        },

        parseOutlineChapters(outlineMd, fallbackCount = 10) {
            const titles = {};
            const lines = String(outlineMd || '').split('\n');
            for (const line of lines) {
                const cleaned = line.replace(/^[#>*\-\s]+/, '').replace(/\*\*/g, '').replace(/__/g, '').trim();
                const m = cleaned.match(/^Bab\s+(\d+)\s*[:.\-–—]\s*(.+)$/i);
                if (m) {
                    const num = parseInt(m[1], 10);
                    const title = m[2].replace(/\(.*?\)\s*$/, '').trim();
                    if (num >= 1 && num <= 50 && title && !titles[num]) {
                        titles[num] = title;
                    }
                }
            }
            const total = Math.max(1, Math.min(30, parseInt(fallbackCount, 10) || Object.keys(titles).length || 10));
            const maxNum = Math.max(total, ...Object.keys(titles).map(n => parseInt(n, 10)).concat([0]));
            const result = [];
            const cappedMax = Math.min(30, maxNum);
            for (let i = 1; i <= cappedMax; i++) {
                result.push({
                    number: i,
                    title: titles[i] || `Bab ${i}`
                });
            }
            return result;
        }
    };

    /* ----------------------------------------------------------------------
       3. STORAGE, MULTI-PROJECT & BACKUP (.JSON)
       ---------------------------------------------------------------------- */
    const PENAAI_STORAGE = {
        onQuotaError: null,

        safeSet(key, value) {
            try {
                localStorage.setItem(key, value);
                return true;
            } catch (e) {
                console.warn('localStorage error:', e);
                if (typeof this.onQuotaError === 'function') {
                    this.onQuotaError(e);
                }
                return false;
            }
        },

        safeGet(key, fallback = null) {
            try {
                const val = localStorage.getItem(key);
                return val === null ? fallback : val;
            } catch (e) {
                return fallback;
            }
        },

        getApiKey() {
            return this.safeGet(PENAAI_CONSTANTS.STORAGE_KEYS.API_KEY, '');
        },

        setApiKey(key) {
            if (!key) {
                try { localStorage.removeItem(PENAAI_CONSTANTS.STORAGE_KEYS.API_KEY); } catch (e) {}
                return true;
            }
            return this.safeSet(PENAAI_CONSTANTS.STORAGE_KEYS.API_KEY, String(key).trim());
        },

        getSettings() {
            try {
                const parsed = JSON.parse(this.safeGet(PENAAI_CONSTANTS.STORAGE_KEYS.SETTINGS, '{}'));
                return Object.assign({}, PENAAI_CONSTANTS.DEFAULT_SETTINGS, parsed || {});
            } catch (e) {
                return Object.assign({}, PENAAI_CONSTANTS.DEFAULT_SETTINGS);
            }
        },

        setSettings(settings) {
            const merged = Object.assign({}, PENAAI_CONSTANTS.DEFAULT_SETTINGS, settings || {});
            return this.safeSet(PENAAI_CONSTANTS.STORAGE_KEYS.SETTINGS, JSON.stringify(merged));
        },

        getTheme() {
            return this.safeGet(PENAAI_CONSTANTS.STORAGE_KEYS.THEME, 'light');
        },

        setTheme(theme) {
            return this.safeSet(PENAAI_CONSTANTS.STORAGE_KEYS.THEME, theme);
        },

        getFontScale() {
            return parseFloat(this.safeGet(PENAAI_CONSTANTS.STORAGE_KEYS.FONT_SCALE, '1')) || 1;
        },

        setFontScale(scale) {
            return this.safeSet(PENAAI_CONSTANTS.STORAGE_KEYS.FONT_SCALE, String(scale));
        },

        createEmptyProject(overrides = {}) {
            const now = Date.now();
            const proj = {
                schemaVersion: PENAAI_CONSTANTS.APP_VERSION,
                id: PENAAI_UTILS.uid('proj'),
                name: 'Proyek Buku Baru',
                createdAt: now,
                updatedAt: now,
                isDemo: false,
                currentPhase: 'welcome',
                activeSectionKey: 'chapter_1',
                bookData: {
                    judul: '',
                    subjudul: '',
                    tema: '',
                    deskripsi: '',
                    targetPembaca: '',
                    tujuan: '',
                    estimasiBab: 10,
                    estimasiHalaman: 150,
                    kategori: 'Pengembangan Diri',
                    gayaPenulisan: 'Profesional & Hangat',
                    sudutPandang: 'Orang Pertama (Saya/Kami)',
                    kedalaman: 'Menengah',
                    // Extra major-publisher fields (optional)
                    penulis: '',
                    bioPenulis: '',
                    penerbit: '',
                    kotaTerbit: 'Jakarta',
                    tahunTerbit: String(new Date().getFullYear()),
                    isbn: '',
                    usp: '',
                    referensiUtama: ''
                },
                analysisContent: '',
                outlineContent: '',
                chapters: [],
                frontMatter: {
                    kata_pengantar: { title: 'Kata Pengantar', content: '', htmlOverride: '', status: 'empty', updatedAt: null },
                    pendahuluan: { title: 'Pendahuluan', content: '', htmlOverride: '', status: 'empty', updatedAt: null }
                },
                backMatter: {
                    penutup: { title: 'Penutup / Epilog', content: '', htmlOverride: '', status: 'empty', updatedAt: null },
                    glosarium: { title: 'Glosarium', content: '', htmlOverride: '', status: 'empty', updatedAt: null },
                    daftar_pustaka: { title: 'Daftar Pustaka', content: '', htmlOverride: '', status: 'empty', updatedAt: null },
                    tentang_penulis: { title: 'Tentang Penulis', content: '', htmlOverride: '', status: 'empty', updatedAt: null },
                    blurb: { title: 'Blurb Sampul Belakang', content: '', htmlOverride: '', status: 'empty', updatedAt: null }
                },
                customSections: [],
                finalOrder: [],
                exportPrefs: {
                    paperSize: 'A5',
                    fontFamily: 'Times New Roman',
                    lineSpacing: '1.5',
                    includeTitlePage: true,
                    includeCopyrightPage: true,
                    includeToc: true,
                    includePageNumbers: true,
                    stripVerifyTags: false,
                    headerText: ''
                },
                factBank: [],
                publisherChecklist: {},
                versions: [],
                chatMessages: [],
                chatHistory: []
            };
            return Object.assign(proj, overrides);
        },

        normalizeProject(raw) {
            const base = this.createEmptyProject();
            if (!raw || typeof raw !== 'object') return base;
            const merged = Object.assign(base, raw);
            merged.bookData = Object.assign(base.bookData, raw.bookData || {});
            merged.bookData.estimasiBab = Math.max(3, Math.min(30, parseInt(merged.bookData.estimasiBab, 10) || 10));
            merged.bookData.estimasiHalaman = Math.max(50, Math.min(500, parseInt(merged.bookData.estimasiHalaman, 10) || 150));
            merged.frontMatter = Object.assign(base.frontMatter, raw.frontMatter || {});
            merged.backMatter = Object.assign(base.backMatter, raw.backMatter || {});
            merged.exportPrefs = Object.assign(base.exportPrefs, raw.exportPrefs || {});
            merged.chapters = Array.isArray(raw.chapters) ? raw.chapters.filter(Boolean) : [];
            merged.customSections = Array.isArray(raw.customSections) ? raw.customSections : [];
            merged.finalOrder = Array.isArray(raw.finalOrder) ? raw.finalOrder : [];
            merged.factBank = Array.isArray(raw.factBank) ? raw.factBank : [];
            merged.versions = Array.isArray(raw.versions) ? raw.versions.slice(-PENAAI_CONSTANTS.MAX_VERSIONS) : [];
            merged.chatMessages = Array.isArray(raw.chatMessages) ? raw.chatMessages.slice(-80) : [];
            merged.chatHistory = Array.isArray(raw.chatHistory) ? raw.chatHistory.slice(-24) : [];
            merged.publisherChecklist = raw.publisherChecklist && typeof raw.publisherChecklist === 'object' ? raw.publisherChecklist : {};
            if (!merged.id) merged.id = PENAAI_UTILS.uid('proj');
            return merged;
        },

        getAllProjects() {
            try {
                const raw = JSON.parse(this.safeGet(PENAAI_CONSTANTS.STORAGE_KEYS.PROJECTS, '[]'));
                if (!Array.isArray(raw)) return [];
                return raw.map(p => this.normalizeProject(p)).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
            } catch (e) {
                return [];
            }
        },

        saveProject(project) {
            if (!project) return false;
            project.updatedAt = Date.now();
            if (project.bookData && project.bookData.judul) {
                project.name = project.bookData.judul.trim() || project.name;
            }
            // Trim history to keep localStorage fast and within limits
            if (Array.isArray(project.versions) && project.versions.length > PENAAI_CONSTANTS.MAX_VERSIONS) {
                project.versions = project.versions.slice(-PENAAI_CONSTANTS.MAX_VERSIONS);
            }
            if (Array.isArray(project.chatHistory) && project.chatHistory.length > 24) {
                project.chatHistory = project.chatHistory.slice(-24);
            }

            const projects = this.getAllProjects().filter(p => p.id !== project.id);
            projects.unshift(project);
            // Keep max 15 projects in browser storage
            const trimmed = projects.slice(0, 15);
            const ok = this.safeSet(PENAAI_CONSTANTS.STORAGE_KEYS.PROJECTS, JSON.stringify(trimmed));
            if (ok) {
                this.safeSet(PENAAI_CONSTANTS.STORAGE_KEYS.ACTIVE_PROJECT_ID, project.id);
            }
            return ok;
        },

        getActiveProjectId() {
            return this.safeGet(PENAAI_CONSTANTS.STORAGE_KEYS.ACTIVE_PROJECT_ID, '');
        },

        loadProject(id) {
            const found = this.getAllProjects().find(p => p.id === id);
            return found || null;
        },

        deleteProject(id) {
            const remaining = this.getAllProjects().filter(p => p.id !== id);
            this.safeSet(PENAAI_CONSTANTS.STORAGE_KEYS.PROJECTS, JSON.stringify(remaining));
            if (this.getActiveProjectId() === id) {
                this.safeSet(PENAAI_CONSTANTS.STORAGE_KEYS.ACTIVE_PROJECT_ID, remaining[0] ? remaining[0].id : '');
            }
            return remaining;
        },

        duplicateProject(id) {
            const orig = this.loadProject(id);
            if (!orig) return null;
            const copy = this.normalizeProject(JSON.parse(JSON.stringify(orig)));
            copy.id = PENAAI_UTILS.uid('proj');
            copy.name = `${orig.name} (Salinan)`;
            if (copy.bookData && copy.bookData.judul) {
                copy.bookData.judul = `${copy.bookData.judul} (Salinan)`;
            }
            copy.createdAt = Date.now();
            copy.updatedAt = Date.now();
            this.saveProject(copy);
            return copy;
        },

        exportProjectJson(project) {
            const payload = {
                app: 'PenaAI 76',
                exportedAt: new Date().toISOString(),
                schemaVersion: PENAAI_CONSTANTS.APP_VERSION,
                project
            };
            const json = JSON.stringify(payload, null, 2);
            const fname = `Backup_PenaAI76_${PENAAI_UTILS.slugifyFilename(project.bookData.judul || project.name)}.json`;
            PENAAI_EXPORT.downloadBlob(json, fname, 'application/json;charset=utf-8');
        },

        importProjectJson(jsonStr) {
            const parsed = JSON.parse(jsonStr);
            const rawProj = parsed && parsed.project ? parsed.project : parsed;
            if (!rawProj || typeof rawProj !== 'object' || (!rawProj.bookData && !rawProj.chapters && !rawProj.outlineContent)) {
                throw new Error('Format file backup JSON tidak dikenali sebagai proyek PenaAI 76.');
            }
            const proj = this.normalizeProject(rawProj);
            proj.id = PENAAI_UTILS.uid('proj');
            proj.name = proj.bookData.judul ? `${proj.bookData.judul}` : (proj.name || 'Proyek Impor');
            proj.updatedAt = Date.now();
            this.saveProject(proj);
            return proj;
        }
    };

    /* ----------------------------------------------------------------------
       4. COMPLETE OFFLINE DEMO ENGINE (TANPA API KEY)
       ---------------------------------------------------------------------- */
    const PENAAI_DEMO = {
        sleep(ms = 650) {
            return new Promise(resolve => setTimeout(resolve, ms));
        },

        getSampleBookData() {
            return {
                judul: 'Fokus di Era Bising',
                subjudul: 'Strategi Praktis Mengelola Perhatian dan Energi untuk Pekerja Pengetahuan',
                tema: 'Produktivitas, Manajemen Perhatian & Psikologi Kerja',
                deskripsi: 'Panduan aplikatif berbasis prinsip kognitif dan kebiasaan kerja modern untuk membantu profesional, pendidik, dan kreator mengurangi distraksi digital, bekerja mendalam tanpa lembur kronis, serta menuntaskan proyek penting secara konsisten.',
                targetPembaca: 'Profesional muda, guru/dosen, manajer, dan pekerja kreatif usia 24–45 tahun yang merasa sibuk seharian tetapi proyek penting tidak selesai.',
                tujuan: 'Setelah membaca buku ini, pembaca mampu membangun sistem fokus harian 90 menit, memangkas gangguan notifikasi hingga lebih realistis, dan menyelesaikan pekerjaan bernilai tinggi dengan energi mental yang terjaga.',
                estimasiBab: 6,
                estimasiHalaman: 150,
                kategori: 'Pengembangan Diri',
                gayaPenulisan: 'Profesional & Hangat',
                sudutPandang: 'Orang Pertama (Saya/Kami)',
                kedalaman: 'Menengah',
                penulis: 'Ilmi, S.Pd., M.Pd.',
                bioPenulis: 'Pendidik, peneliti literasi, dan pengembang sistem pembelajaran produktif yang aktif mendampingi penulis dan praktisi menghasilkan karya nonfiksi berkualitas.',
                penerbit: 'Draf Mandiri / Siap Ajukan Penerbit Mayor',
                kotaTerbit: 'Surabaya',
                tahunTerbit: String(new Date().getFullYear()),
                isbn: '(Diisi oleh Penerbit)',
                usp: 'Menggabungkan protokol fokus singkat 90 menit yang ramah jadwal kerja Indonesia (rapat, WhatsApp kantor, tugas ganda) dengan lembar audit energi mingguan yang langsung bisa dipraktikkan tanpa aplikasi berbayar.',
                referensiUtama: 'Catatan wawancara praktisi kerja pengetahuan & literatur psikologi atensi klasik (verifikasi sitasi final sebelum terbit).'
            };
        },

        generateAnalysis(bd) {
            const judul = bd.judul || 'Fokus di Era Bising';
            const subjudul = bd.subjudul || '(Belum diisi — sangat disarankan menambahkan subjudul)';
            const target = bd.targetPembaca || 'Pembaca umum';
            const tujuan = bd.tujuan || 'Memberikan pemahaman dan langkah praktis';
            const bab = parseInt(bd.estimasiBab, 10) || 6;
            const hal = parseInt(bd.estimasiHalaman, 10) || 150;
            const estTotalKata = hal * 275;
            const estKataBab = Math.round(estTotalKata / (bab + 1));

            return `## Evaluasi Editor Senior (Mode Demo)

**Konsep:** *${judul}* — *${subjudul}*  
**Skor Kesiapan Awal Penerbit Mayor:** **82 / 100** (Fondasi kuat, siap dipertajam ke tahap kerangka)

---

### 1. Kekuatan Utama Konsep
- **Relevansi Pasar Tinggi:** Topik *${bd.tema || 'pengembangan diri'}* pada kategori **${bd.kategori}** selalu dicari pembaca Indonesia, terutama ketika disajikan sebagai solusi praktis atas masalah sehari-hari.
- **Janji Nilai Terukur:** Tujuan buku (*"${tujuan}"*) sudah mengarah pada transformasi nyata pembaca, bukan sekadar kumpulan teori abstrak.
- **Gaya Komunikasi Tepat Sasaran:** Kombinasi gaya **${bd.gayaPenulisan}** dengan sudut pandang **${bd.sudutPandang}** dan kedalaman **${bd.kedalaman}** membuat materi kompleks mudah dicerna tanpa terkesan menggurui.
- **Skala Buku Realistis:** Target **${bab} bab** untuk **${hal} halaman** (~${estTotalKata.toLocaleString('id-ID')} kata total atau ~${estKataBab.toLocaleString('id-ID')} kata/bab termasuk pengantar dan penutup) ideal untuk format buku populer ukuran A5 atau UNESCO.

### 2. Area yang Perlu Diperkuat (Catatan Kritis Editor)
1. **Diferensiasi di Rak Toko Buku (USP):** Pembaca sudah banyak melihat buku sejenis. Anda perlu menegaskan *apa satu metode atau kerangka kerja unik* yang hanya ada di buku ini agar editor akuisisi langsung melihat daya jualnya.
2. **Ketajaman Target Pembaca:** Sasaran *"${target}"* cukup baik, tetapi saat menulis contoh dan studi kasus nanti, hindari contoh yang terlalu umum. Gunakan situasi nyata (misal rapat daring beruntun, budaya grup pesan kerja, kelelahan pasca-shift).
3. **Standar Akurasi & Fakta:** Setiap klaim persentase, angka riset, atau teori psikologi wajib disertai sumber primer yang diverifikasi. Penanda \`[VERIFIKASI DIBUTUHKAN]\` akan otomatis dipasang pada bagian yang perlu pengecekan lanjutan.
4. **Keseimbangan Teori vs. Aksi:** Buku nonfiksi *bestseller* di Indonesia umumnya memakai proporsi 40% kerangka pikir, 35% kisah/studi kasus, dan 25% latihan/checklist yang langsung dipakai.

### 3. Rekomendasi Perbaikan Konkret
- **Uji Judul:** Pastikan judul utama memicu rasa ingin tahu dalam 3 detik, sedangkan subjudul menjelaskan **siapa pembacanya** dan **hasil konkret apa** yang mereka raih.
- **Sisipkan *Signature Framework*:** Beri nama yang mudah diingat pada metode inti Anda (misal: *Ritme 3-90*, *Audit Kebisingan*, atau *Jurnal Energi*).
- **Siapkan Bank Studi Kasus Lokal:** Catat minimal 1 kisah nyata (atau ilustrasi realistis berlabel jelas) per bab di panel **Fact Bank / Referensi** agar naskah terasa otentik.

> **Kesimpulan Editor:** Konsep ini layak dilanjutkan ke **Tahap 2: Penyusunan Kerangka Buku**. Anda juga dapat mencoba fitur **Edit Data** atau berdiskusi lewat obrolan editor di sebelah kanan untuk menguji alternatif judul dan USP.`;
        },

        generateOutline(bd) {
            const judul = bd.judul || 'Fokus di Era Bising';
            const totalBab = Math.max(3, Math.min(30, parseInt(bd.estimasiBab, 10) || 6));
            const theme = (bd.tema || 'penguasaan keterampilan utama').toLowerCase();

            const blueprint = [
                { t: 'Mengapa Kita Sibuk Tetapi Tidak Maju', pts: ['Anatomi kebisingan modern dan ilusi produktivitas semu', 'Biaya tersembunyi perpindahan konteks pada kualitas keputusan', 'Diagnostik mandiri: seberapa bocor perhatian harian Anda?'] },
                { t: 'Mitos Multitasking dan Energi Mental Terbatas', pts: ['Cara kerja perhatian terarah vs. perhatian reaktif', 'Mengapa tekad saja selalu kalah dari desain lingkungan', 'Peta energi biologis dan jam emas kognitif pribadi'] },
                { t: 'Merancang Lingkungan yang Mendukung Fokus', pts: ['Audit notifikasi, meja kerja, dan ritme komunikasi digital', 'Menerapkan gesekan positif untuk kebiasaan yang ingin dibangun', 'Menyepakati batas sehat di tengah budaya kerja yang selalu aktif'] },
                { t: 'Metode Inti: Blok Fokus Terstruktur 90 Menit', pts: ['Langkah persiapan sebelum memulai sesi kerja mendalam', 'Teknik menjaga momentum saat godaan distraksi muncul', 'Protokol pemulihan singkat agar energi tidak cepat habis'] },
                { t: 'Mengubah Rencana Menjadi Kebiasaan Konsisten', pts: ['Menetapkan 1–3 prioritas berdampak tinggi setiap pekan', 'Mengatasi prokrastinasi dengan langkah pembuka 5 menit', 'Sistem evaluasi mingguan sederhana tanpa rasa bersalah'] },
                { t: 'Mempertahankan Fokus di Tengah Krisis & Kolaborasi', pts: ['Strategi rapat efektif dan komunikasi asinkron yang jernih', 'Menghadapi gangguan mendadak tanpa merusak ritme seharian', 'Membangun rencana berkelanjutan untuk 90 hari ke depan'] },
                { t: 'Studi Kasus Penerapan Nyata di Berbagai Profesi', pts: ['Penerapan pada pekerja kantoran dengan jadwal rapat padat', 'Strategi untuk pendidik, peneliti, dan kreator mandiri', 'Pelajaran penting dari kegagalan implementasi minggu pertama'] },
                { t: 'Pengukuran Kemajuan dan Indikator Dampak', pts: ['Membedakan jam kerja panjang dengan luaran bernilai tinggi', 'Kartu skor mingguan sederhana berbasis bukti hasil', 'Menyesuaikan sistem seiring perubahan fase hidup dan karier'] },
                { t: 'Mengelola Kelelahan Digital dan Pemulihan Aktif', pts: ['Tanda awal kelelahan kognitif yang sering diabaikan', 'Ritual akhir hari kerja agar pikiran benar-benar istirahat', 'Menjaga kualitas tidur dan keseimbangan peran pribadi'] },
                { t: 'Peta Jalan Implementasi Jangka Panjang', pts: ['Menyatukan seluruh kebiasaan menjadi budaya kerja pribadi', 'Menjadi teladan fokus sehat di tim atau keluarga', 'Checklist evaluasi triwulan untuk terus bertumbuh'] }
            ];

            let babMd = '';
            for (let i = 1; i <= totalBab; i++) {
                const pick = blueprint[(i - 1) % blueprint.length];
                const title = i <= blueprint.length ? pick.t : `Pendalaman & Aksi Lanjutan ${bd.tema || 'Strategi'} (Bagian ${i})`;
                babMd += `\n### Bab ${i}: ${title}\n`;
                pick.pts.forEach(pt => {
                    babMd += `- ${pt}\n`;
                });
                babMd += `- *Latihan praktis:* Checklist implementasi Bab ${i} untuk ${theme}\n`;
            }

            return `# Kerangka Buku: ${judul}

*(Disusun dalam Mode Demo — ${totalBab} Bab Terstruktur dari Pemahaman Dasar hingga Implementasi)*

## Bagian Pembuka (Front Matter)
- **Kata Pengantar** — Latar belakang kegelisahan penulis, tujuan praktis buku, dan apresiasi kepada pembaca.
- **Daftar Isi** — Peta navigasi menyeluruh buku beserta struktur latihan.
- **Pendahuluan** — Mengapa topik *${bd.tema || 'ini'}* mendesak saat ini, masalah utama yang dipecahkan, serta panduan cara membaca buku ini agar berdampak nyata.

## Bagian Isi Utama (${totalBab} Bab)
${babMd}
## Bagian Penutup (Back Matter)
- **Penutup / Epilog** — Sintesis gagasan inti, tantangan rencana aksi 30 hari pertama, dan pesan penutup inspiratif.
- **Glosarium** — Definisi ringkas istilah-istilah kunci yang digunakan di seluruh buku.
- **Daftar Pustaka** — Daftar referensi utama terverifikasi dan sumber bacaan lanjutan.
- **Tentang Penulis** — Profil profesional, pengalaman relevan, dan saluran komunikasi pembaca.
- **Blurb Sampul Belakang** — Teks promosi ringkas untuk kebutuhan pengajuan penerbit mayor dan pemasaran.`;
        },

        generateChapter(bd, chapterNum, chapterTitle) {
            const num = parseInt(chapterNum, 10) || 1;
            const judulBuku = bd.judul || 'Fokus di Era Bising';
            const tema = bd.tema || 'manajemen perhatian dan produktivitas';
            const pov = (bd.sudutPandang || '').includes('Ketiga') ? 'penulis' : 'saya';
            const povCap = pov === 'penulis' ? 'Penulis' : 'Saya';
            const gaya = bd.gayaPenulisan || 'Profesional & Hangat';

            const defaultTitles = {
                1: 'Mengapa Kita Sibuk Tetapi Tidak Maju',
                2: 'Mitos Multitasking dan Energi Mental Terbatas',
                3: 'Merancang Lingkungan yang Mendukung Fokus'
            };
            const title = (chapterTitle && !/^Bab\s+\d+$/i.test(chapterTitle))
                ? chapterTitle
                : (defaultTitles[num] || `Menguasai Pilar Ke-${num} dalam ${tema}`);

            const nextHint = num < (parseInt(bd.estimasiBab, 10) || 6)
                ? `Bab ${num + 1}`
                : 'bagian Penutup dan Rencana Aksi 30 Hari';

            return `# Bab ${num}: ${title}

## Tujuan Pembelajaran
Setelah menyelesaikan Bab ${num} ini, Anda diharapkan mampu:
1. Menjelaskan perbedaan mendasar antara aktivitas yang sekadar menyita waktu dan pekerjaan yang menghasilkan dampak nyata terkait **${tema}**.
2. Mengidentifikasi minimal tiga pemicu distraksi atau hambatan utama yang paling sering menggerus fokus Anda setiap hari.
3. Menyusun satu protokol sederhana berbasis bukti pribadi untuk diterapkan dalam tujuh hari ke depan.

## Pengantar Bab
Pernahkah Anda menutup laptop pada pukul enam sore dengan rasa lelah luar biasa, tetapi ketika bertanya pada diri sendiri *"Apa satu hal penting yang benar-benar selesai hari ini?"*, pikiran Anda mendadak kosong?

Jika jawabannya pernah, Anda tidak sendirian. Dalam pengalaman ${pov} mendampingi banyak praktisi—mulai dari pendidik, pekerja kantoran, hingga pemilik usaha kecil—masalah utama mereka jarang sekali soal kurangnya kecerdasan atau kemalasan. Akar masalahnya hampir selalu terletak pada cara kita merespons banjir informasi dan tugas kecil yang terasa mendesak.

Dalam bab ini, kita akan membedah fondasi **${title}** secara jujur, terukur, dan langsung relevan dengan keseharian Anda saat membaca *${judulBuku}* dengan pendekatan **${gaya}**.

## Isi Bab

### 1. Membedah Ilusi Kesibukan vs. Kemajuan Nyata
Kesibukan adalah keadaan ketika kalender penuh, kotak masuk terus bergerak, dan tangan tak pernah berhenti mengetik. Sebaliknya, kemajuan nyata terjadi ketika upaya kita menggeser jarum pada masalah paling bernilai tinggi.

Perbedaan keduanya tampak sepele di atas kertas, tetapi dampaknya sangat besar dalam jangka panjang. Banyak orang secara tidak sadar memilih tugas mudah—membalas pesan cepat, merapikan berkas kecil, atau membuka rapat tanpa agenda—karena otak menyukai sensasi selesai dalam hitungan detik. [VERIFIKASI DIBUTUHKAN: rujukan riset psikologi kognitif terkait reward dopamine dari tugas mikro]

Masalahnya, setiap kali kita berpindah dari satu tugas ke tugas lain, perhatian kita tidak langsung pindah 100 persen. Sebagian sisa perhatian tertinggal di tugas sebelumnya. Akibatnya, energi terkuras dua kali lipat lebih cepat, sementara mutu hasil kerja justru turun.

| Dimensi | Pola Sibuk Semu | Pola Fokus Berdampak |
| :--- | :--- | :--- |
| **Patokan Keberhasilan** | Banyaknya pesan terbalas & durasi kerja | Tuntasnya 1–2 luaran bernilai tinggi |
| **Cara Merespons Gangguan** | Langsung dicek setiap kali berbunyi | Dikumpulkan pada jadwal jeda tertentu |
| **Kondisi Energi Sore Hari** | Lelah, cemas, dan merasa tertinggal | Letih wajar disertai rasa lega & kendali |
| **Dampak Jangka Panjang** | Stagnasi & kelelahan mental | Pertumbuhan kompetensi & reputasi kerja |

### 2. Tiga Sumber Kebocoran Perhatian di Keseharian
Mengapa begitu sulit mempertahankan konsentrasi pada satu pekerjaan utama selama 60 menit penuh? Secara praktis, ada tiga sumber utama yang saling menguatkan:

- **Pemicu Eksternal (Teknologi & Ekspektasi):** Notifikasi grup pesan kerja, panggilan mendadak, serta budaya *"harus cepat dibalas"* membuat pikiran selalu dalam mode siaga.
- **Pemicu Internal (Bosan & Cemas):** Saat menghadapi tugas sulit—seperti menulis laporan atau menyusun kurikulum—rasa tidak nyaman mendorong kita mencari pelarian cepat ke layar ponsel.
- **Ketiadaan Definisi Selesai:** Kita sering menulis daftar tugas yang kabur seperti *"Kerjakan presentasi"*, padahal otak jauh lebih mudah fokus pada langkah spesifik seperti *"Susun tiga poin pembuka dan satu studi kasus slide 1–4"*.

### 3. Kerangka Solusi 3 Langkah: Sadari, Batasi, Tuntaskan
Untuk mengubah pola tersebut tanpa harus mengganti pekerjaan atau membeli perangkat mahal, gunakan tiga langkah berurutan berikut:

1. **Sadari Polanya Selama 2 Hari:** Catat setiap kali Anda terputus dari pekerjaan inti. Jangan langsung menghakimi diri; cukup kenali apakah pemicunya dari luar (orang lain/aplikasi) atau dari dalam (rasa jenuh/bingung).
2. **Batasi Akses Saat Sesi Inti:** Buat jendela fokus terproteksi. Matikan suara notifikasi tidak mendesak, beri tahu rekan mengenai jam tidak diganggu, dan tutup tab peramban yang tidak relevan.
3. **Tuntaskan Satu Target Kecil:** Mulai setiap sesi dengan satu kalimat tujuan yang jelas. Begitu satu blok selesai, beri jeda 10–15 menit tanpa layar untuk memulihkan kejernihan berpikir.

## Studi Kasus / Ilustrasi Realistis
*(Ilustrasi gabungan untuk tujuan pembelajaran)*

Bayangkan Raka, seorang koordinator proyek di Jakarta yang kerap lembur tiga malam dalam seminggu. Setiap pagi pukul 08.30 ia membuka tiga grup pesan kantor sekaligus, membalas surel sambil menyantap sarapan, dan menunda laporan strategis hingga pukul 15.00. Saat itu, energinya sudah habis terkuras oleh rapat dan ratusan pesan mikro.

Setelah mencoba audit perhatian selama dua hari, Raka menemukan fakta mengejutkan: ia memeriksa ponsel puluhan kali hanya pada jam kerja pagi. Pada minggu berikutnya, Raka membuat satu perubahan kecil—pukul 08.30 hingga 10.00 adalah blok *"Kerja Utama Tanpa Layar Notifikasi"*. Ia mengabarkan timnya bahwa pesan mendesak tetap bisa disampaikan lewat telepon langsung.

Hasilnya dalam dua minggu sangat terasa. Laporan strategis yang sebelumnya molor berhari-hari selesai di pagi hari dengan mutu lebih tajam. Sisa siang ia gunakan untuk kolaborasi, rapat, dan koordinasi secara lebih tenang tanpa membawa kecemasan pulang ke rumah.

## Analogi
Bayangkan perhatian Anda seperti **air bersih dalam sebuah ember yang penuh lubang jarum**. Anda bisa terus menuangkan lebih banyak air—menambah jam lembur, minum kopi lebih kuat, atau mencari aplikasi produktivitas baru—tetapi selama lubang-lubangnya tidak ditambal, ember itu tidak akan pernah penuh.

Menata fokus bukan soal memaksa diri bekerja sekeras mesin, melainkan **menambal kebocoran kecil** satu per satu sehingga energi yang sudah Anda miliki mengalir utuh ke tujuan yang paling berarti.

## Tips Praktis
1. **Terapkan Aturan 10 Menit Pertama:** Sebelum membuka aplikasi pesan di pagi hari, tuliskan satu tugas terpenting yang wajib bergerak maju hari ini.
2. **Gunakan Pemicu Visual Sederhana:** Letakkan ponsel di luar jangkauan tangan atau balik layarnya menghadap meja saat Anda membutuhkan konsentrasi tinggi.
3. **Kelompokkan Tugas Dangkal (*Batching*):** Tetapkan dua slot khusus—misalnya pukul 11.30 dan 16.00—untuk membalas seluruh pesan rutin sekaligus.
4. **Sediakan Kalimat Batasan Sopan:** Gunakan pesan status jelas seperti *"Sedang dalam sesi kerja fokus hingga pukul 10.00; telepon langsung bila darurat."*

## Kesalahan Umum
- **Mengubah Segalanya dalam Semalam:** Mencoba langsung melakukan detoks digital total justru sering memicu rasa kewalahan dan kembali ke kebiasaan lama pada hari ketiga.
- **Mengandalkan Niat Saja:** Menaruh ponsel menyala tepat di samping keyboard sambil berharap *"saya akan kuat menahannya"* adalah strategi yang hampir pasti gagal ketika Anda lelah.
- **Menyamakan Istirahat dengan Scrolling:** Mengganti pekerjaan layar laptop dengan media sosial di layar ponsel tetap membebani sistem perhatian; cobalah berjalan kaki singkat, meregangkan bahu, atau memandang jauh ke luar jendela.

## Ringkasan Bab
- Kesibukan padat tidak sama dengan kemajuan bermakna; kuncinya ada pada perlindungan energi mental untuk tugas berdampak tinggi.
- Gangguan perhatian berasal dari kombinasi pemicu eksternal, pemicu internal, dan target kerja yang terlalu kabur.
- Melalui pola **Sadari – Batasi – Tuntaskan**, siapa pun bisa memulihkan kendali waktu kerja secara bertahap tanpa alat berbayar.
- Perubahan kecil yang konsisten jauh lebih efektif dibanding ambisi perubahan drastis yang tidak realistis.

## Refleksi
Luangkan lima menit tenang dan tuliskan jawaban jujur atas tiga pertanyaan berikut di buku catatan Anda:
1. Selama tiga hari terakhir, aktivitas sibuk apa yang paling sering menyamar sebagai *"pekerjaan penting"* dalam keseharian Anda?
2. Kapan waktu 60–90 menit dalam sehari ketika pikiran Anda secara alami paling jernih?
3. Siapa satu orang di lingkungan kerja atau keluarga yang perlu Anda ajak bicara agar ritme fokus baru Anda berjalan mulus?

## Latihan / Checklist Implementasi
Pilih dan tandai komitmen realistis yang akan Anda jalankan selama 7 hari ke depan:
- [ ] Mencatat 3 pemicu distraksi paling dominan pada hari pertama dan kedua.
- [ ] Menentukan 1 blok fokus harian minimal 60 menit di jadwal kalender pribadi.
- [ ] Mematikan notifikasi suara untuk aplikasi non-darurat selama blok fokus.
- [ ] Menuliskan 1 hasil konkret yang ingin selesai sebelum membuka aplikasi pesan.
- [ ] Mengevaluasi hasil minggu pertama pada akhir pekan (10 menit tanpa menyalahkan diri).

## Transisi
Pada bab ini, kita telah mengenali kebocoran utama perhatian dan melihat bahwa perbaikan dimulai dari langkah kecil yang terukur. Namun, ada satu keyakinan lama yang masih diam-diam menyabotase banyak pekerja cerdas: keyakinan bahwa kita bisa mengerjakan dua atau tiga hal berat sekaligus dengan sama baiknya. Di **${nextHint}**, kita akan membongkar fakta kerja pikiran di balik ilusi tersebut dan merancang cara kerja yang jauh lebih manusiawi.`;
        },

        generateSection(bd, sectionKey, chapters) {
            const judul = bd.judul || 'Fokus di Era Bising';
            const penulis = bd.penulis || 'Tim Penulis';
            const kota = bd.kotaTerbit || 'Surabaya';
            const tahun = bd.tahunTerbit || String(new Date().getFullYear());
            const totalBab = chapters.filter(c => c && c.content).length;

            if (sectionKey === 'kata_pengantar') {
                return `# Kata Pengantar

Puji syukur ke hadirat Tuhan Yang Maha Esa atas terselesaikannya draf naskah *${judul}*. Buku ini lahir dari satu kegelisahan sederhana yang kerap muncul dalam ruang kerja dan percakapan sehari-hari: begitu banyak orang bekerja keras dari pagi hingga malam, tetapi justru merasa semakin terengah-engah dan jauh dari karya terbaik mereka.

Di tengah arus informasi yang tak pernah tidur, kemampuan mempertahankan perhatian dan kejernihan berpikir bukan lagi sekadar keahlian tambahan, melainkan fondasi ketenangan hidup dan keunggulan profesional. Melalui buku ini, saya berupaya merangkum gagasan **${bd.tema || 'produktivitas sehat'}** ke dalam kerangka praktis yang membumi, realistis, dan bisa langsung diterapkan bahkan pada jadwal yang sangat padat.

Ucapan terima kasih yang tulus saya sampaikan kepada keluarga, rekan sejawat, para pembaca awal, serta editor yang telah memberi masukan tajam demi kualitas naskah ini. Semoga setiap halaman di dalamnya menjadi teman diskusi yang hangat dan pemicu langkah perubahan nyata bagi Anda.

*Selamat membaca dan selamat menemukan kembali ritme terbaik Anda.*

${kota}, ${tahun}  
**${penulis}**`;
            }

            if (sectionKey === 'pendahuluan') {
                return `# Pendahuluan

## Mengapa Buku Ini Ditulis?
Kita hidup di zaman yang penuh paradoks. Perangkat kerja semakin cepat dan serba terhubung, tetapi waktu untuk berpikir tenang terasa semakin langka. Pesan masuk menuntut jawaban segera, daftar tugas terus beranak pinak, dan batas antara jam kerja serta waktu istirahat perlahan kabur.

Buku *${judul}* ditulis secara khusus untuk **${bd.targetPembaca || 'Anda yang ingin bekerja lebih terarah dan bermakna'}**. Janji utamanya sederhana namun tegas: **${bd.tujuan || 'membantu Anda menguasai fokus secara realistis tanpa kelelahan kronis'}**.

## Cara Membaca Buku Ini agar Berdampak
Buku ini dirancang bukan untuk sekadar dibaca sekali lalu disimpan di rak. Agar manfaatnya maksimal, Anda dapat mengikuti alur berikut:
1. **Baca secara berurutan** dari bab awal untuk memahami fondasi masalah sebelum masuk ke teknik praktis.
2. **Jangan lewati bagian Refleksi dan Checklist Implementasi** di akhir setiap bab; perubahan lahir dari praktik kecil, bukan hafalan konsep.
3. **Terapkan prinsip satu perbaikan per minggu.** Tidak perlu sempurna—konsistensi jauh lebih berharga dibanding kecepatan.

Saat ini draf Anda memuat **${totalBab} bab** yang siap diperluas dan disunting sesuai kebutuhan akhir penerbitan. Mari kita mulai langkah pertama.`;
            }

            if (sectionKey === 'penutup') {
                return `# Penutup

Anda telah menyelesaikan perjalanan utama membaca *${judul}*. Namun, seperti setiap keterampilan penting dalam hidup, akhir dari buku ini sesungguhnya adalah awal dari eksperimen pribadi Anda.

Anda tidak harus menjadi pribadi yang selalu sempurna, bebas gangguan seratus persen, atau produktif setiap detik. Yang jauh lebih penting adalah kemampuan Anda untuk **sadar ketika fokus mulai melenceng**, lalu dengan tenang mengarahkan kembali perhatian pada hal yang benar-benar bernilai.

## Tantangan Rencana Aksi 30 Hari
- **Hari 1–7 (Tahap Audit):** Kenali tiga gangguan terbesar Anda dan amankan satu jam emas setiap pagi tanpa notifikasi.
- **Hari 8–14 (Tahap Proteksi):** Bangun kebiasaan blok kerja fokus 60–90 menit beserta jeda pemulihan tanpa layar.
- **Hari 15–21 (Tahap Kolaborasi):** Komunikasikan ritme respons pesan yang sehat kepada tim atau keluarga.
- **Hari 22–30 (Tahap Evaluasi):** Tinjau kemajuan nyata Anda, rayakan keberhasilan kecil, dan sempurnakan rutinitas untuk tiga bulan berikutnya.

Terima kasih telah mengizinkan buku ini menemani proses bertumbuh Anda. Semoga setiap jam yang Anda lindungi membawa karya yang lebih bermakna dan hati yang lebih tenang.`;
            }

            if (sectionKey === 'glosarium') {
                return `# Glosarium

- **Audit Perhatian:** Proses mencatat secara sadar sumber gangguan eksternal dan internal selama periode kerja tertentu untuk menemukan pola kebocoran fokus.
- **Batching (Pengelompokan Tugas):** Strategi menyelesaikan beberapa tugas ringan sejenis—seperti membalas pesan atau administrasi rutin—dalam satu slot waktu khusus.
- **Blok Fokus:** Periode waktu kerja terproteksi (biasanya 60–90 menit) yang didedikasikan penuh untuk satu tugas bernilai tinggi tanpa gangguan notifikasi.
- **Energi Kognitif:** Kapasitas mental yang terbatas untuk mengambil keputusan, menganalisis masalah kompleks, dan mempertahankan konsentrasi mendalam.
- **Gesekan Positif:** Pengaturan lingkungan yang sengaja membuat kebiasaan produktif menjadi lebih mudah dimulai dan kebiasaan mengganggu menjadi sedikit lebih sulit diakses.
- **Perpindahan Konteks (*Context Switching*):** Kondisi saat otak berpindah berulang kali antar-tugas berbeda, yang meninggalkan sisa beban perhatian dan menurunkan efisiensi kerja.
- **Ritme Pemulihan Aktif:** Jeda singkat tanpa paparan layar di antara sesi kerja berat untuk memulihkan kejernihan pikiran.`;
            }

            if (sectionKey === 'daftar_pustaka') {
                return `# Daftar Pustaka

> **Catatan Editor:** Sesuai standar anti-halusinasi PenaAI 76, Mode Demo tidak mengarang sitasi buku atau tahun terbit fiktif. Ganti atau lengkapi daftar di bawah ini dengan sumber primer yang benar-benar Anda baca dan verifikasi.

${bd.referensiUtama ? `### Catatan Sumber Penulis\n${bd.referensiUtama}\n\n` : ''}### Placeholder Format Referensi (Gaya APA 7)
1. [VERIFIKASI DIBUTUHKAN: Nama Belakang Penulis, Inisial. (Tahun). *Judul Buku Referensi Utama*. Kota: Penerbit.]
2. [VERIFIKASI DIBUTUHKAN: Nama Peneliti. (Tahun). Judul artikel jurnal terkait perhatian/kognitif. *Nama Jurnal*, Volume(Nomor), Halaman. DOI/URL.]
3. [VERIFIKASI DIBUTUHKAN: Laporan resmi lembaga / sumber data statistik lokal Indonesia yang dikutip di dalam naskah.]`;
            }

            if (sectionKey === 'tentang_penulis') {
                return `# Tentang Penulis

**${penulis}**

${bd.bioPenulis || 'Penulis buku nonfiksi, praktisi, dan pengembang materi pembelajaran yang berfokus membantu pembaca menerjemahkan gagasan kompleks menjadi langkah praktis sehari-hari.'}

Melalui karya-karya yang berbasis prinsip kejelasan, akurasi, dan kebermanfaatan nyata, ${penulis} terus aktif berbagi wawasan melalui seminar, kelas pelatihan, dan tulisan reflektif.

---
*Kontak & Kolaborasi (Lengkapi sebelum terbit):*  
Email: [nama@domain.com]  
Media Sosial: [@akunpenulis]  
Situs Web: [https://situspenulis.com]`;
            }

            if (sectionKey === 'blurb') {
                return `# Blurb Sampul Belakang

**Sibuk sepanjang hari, tetapi mengapa pekerjaan terpenting Anda justru tak kunjung selesai?**

Di dunia kerja yang serba cepat, kita dikelilingi notifikasi tiada henti, rapat tanpa jeda, dan ekspektasi untuk selalu siap sedia. Akibatnya, energi terkuras sebelum siang berakhir dan kualitas karya ikut menurun.

Dalam ***${judul}***, ${penulis} membongkar akar masalah hilangnya perhatian sekaligus menawarkan panduan praktis yang ramah jadwal nyata. Anda akan mempelajari:
- Mengapa sibuk semu diam-diam menghambat kemajuan karier dan ketenangan pikiran.
- Cara menambal kebocoran perhatian dari gangguan teknologi maupun rasa jenuh internal.
- Metode blok fokus terstruktur yang bisa langsung diterapkan tanpa aplikasi berbayar.
- Lembar refleksi, studi kasus, dan rencana aksi 30 hari yang siap dipraktikkan.

Jika Anda seorang **${bd.targetPembaca || 'profesional, pendidik, atau kreator'}** yang rindu menuntaskan karya penting dengan pikiran jernih tanpa mengorbankan kesehatan mental, buku ini adalah peta jalan yang Anda butuhkan.

> *"Bukan tentang menambah jam kerja hingga larut malam, melainkan menjaga kualitas perhatian untuk hal yang benar-benar menentukan."*

---
**Tagline Promosi:** *Kurangi bising, lindungi energi, tuntaskan yang terpenting.*`;
            }

            return `# Bagian Tambahan\n\nMulai tulis isi bagian ini secara langsung.`;
        },

        generateChatReply(userMessage, project, activeContext) {
            const msg = String(userMessage || '').toLowerCase();
            const bd = project.bookData || {};
            const judul = bd.judul || 'Fokus di Era Bising';

            if (/judul|subjudul/.test(msg)) {
                return {
                    text: `Berikut **5 alternatif judul & subjudul** bergaya penerbit mayor untuk konsep Anda (Mode Demo):\n\n1. **${judul}: Seni Bekerja Tenang di Dunia yang Terlalu Cepat** — Kuat secara emosional dan memikat pembaca yang lelah.\n2. **Mode Fokus: Protokol 90 Menit untuk Menuntaskan Karya Bernilai Tinggi** — Menjual metode konkret & terukur.\n3. **Jangan Sibuk Dulu! Panduan Praktis Mengatur Energi dan Prioritas Harian** — Kontrarian, menarik di rak toko buku.\n4. **Satu Hal Penting: Cara Sederhana Melawan Distraksi Tanpa Lembur Kronis** — Singkat, mudah diingat, langsung ke hasil.\n5. **Jernih di Tengah Bising: Sistem Fokus Realistis bagi Pekerja Pengetahuan** — Profesional dan berkelas untuk segmen korporat/akademisi.\n\n*Tips editor:* Uji 2 judul favorit Anda kepada 5–10 calon pembaca target sebelum memutuskan.`,
                    suggestedApply: null
                };
            }
            if (/usp|beda|kompetitor|nilai jual/.test(msg)) {
                return {
                    text: `**Rumusan USP (Unique Selling Proposition) yang Disarankan:**\n\n> *"Berbeda dari buku produktivitas asing yang mengasumsikan ruang kerja sunyi dan kendali penuh atas jadwal, **${judul}** dirancang khusus untuk realitas kerja yang sarat rapat, pesan grup instan, dan peran ganda—dengan sistem fokus praktis 60–90 menit tanpa aplikasi berbayar."* \n\nGunakan kalimat ini di **Proposal Penerbit**, **Blurb Sampul Belakang**, dan halaman pertama **Pendahuluan**.`,
                    suggestedApply: null
                };
            }
            if (/blurb|sampul belakang|sinopsis/.test(msg)) {
                const blurb = this.generateSection(bd, 'blurb', project.chapters);
                return {
                    text: `Berikut draf **Blurb Sampul Belakang** yang siap Anda salin atau terapkan langsung:\n\n${blurb}`,
                    suggestedApply: { targetType: 'backMatter', targetKey: 'blurb', label: 'Terapkan ke Blurb Sampul Belakang', content: blurb }
                };
            }
            if (/verifikasi|fakta|cek fakta|sumber/.test(msg)) {
                const activeText = activeContext && activeContext.text ? activeContext.text : '';
                const qa = PENAAI_UTILS.analyzeTextQuality(activeText, false);
                return {
                    text: `**Hasil Audit Fakta Cepat (Mode Demo):**\n- Ditemukan **${qa.verifyCount}** tanda \`[VERIFIKASI DIBUTUHKAN]\` pada teks aktif.\n- Ditemukan **${qa.numberClaims}** klaim angka/persentase.\n\n**Prinsip Penerbit Mayor:** Pastikan setiap statistik, nama peneliti, dan kutipan langsung memiliki sumber primer yang Anda pegang. Buka tombol **Audit Kualitas (QA)** di bilah kerja untuk melompat langsung ke setiap penanda verifikasi.`,
                    suggestedApply: null
                };
            }
            if (/kesiapan|layak terbit|evaluasi|audit/.test(msg)) {
                const writtenChaps = project.chapters.filter(c => c && c.content).length;
                return {
                    text: `**Tinjauan Kesiapan Penerbit Mayor (Mode Demo):**\n- Bab terisi: **${writtenChaps} / ${bd.estimasiBab || 6}** bab.\n- **5 Prioritas Sebelum Mengirim ke Penerbit:**\n  1. Selesaikan seluruh draf bab inti dan pastikan setiap bab memenuhi 12 elemen wajib.\n  2. Bereskan semua penanda \`[VERIFIKASI DIBUTUHKAN]\` dengan referensi asli.\n  3. Lengkapi *Kata Pengantar, Pendahuluan, Penutup, Daftar Pustaka,* dan *Tentang Penulis*.\n  4. Lakukan penyuntingan bahasa akhir (EYD V) di tahap **Edit Langsung & Unduh**.\n  5. Sertakan **Proposal Penerbit (.doc)** saat menghubungi editor akuisisi.`,
                    suggestedApply: null
                };
            }
            if (/revisi|perbaiki|eyd|ringkas|perdalam|analogi|tips|hangat|tulis ulang/.test(msg) && activeContext && activeContext.type === 'chapter') {
                const enhanced = this.generateChapter(bd, activeContext.chapterNumber, activeContext.title) + `\n\n> **Catatan Revisi Editor (Mode Demo):** Versi ini telah dirapikan alurnya, diperkuat keterbacaannya agar ringkas dan hangat sesuai permintaan *"${userMessage.slice(0, 80)}"*, serta tetap mempertahankan struktur 12 bagian wajib. Anda dapat menekan tombol di bawah untuk menerapkannya ke naskah utama (versi sebelumnya akan disimpan otomatis di Riwayat Versi).`;
                return {
                    text: `Saya telah menyiapkan **draf revisi Bab ${activeContext.chapterNumber}** yang lebih tajam, mengalir sesuai EYD V, dan mempertahankan seluruh struktur wajib.\n\nKlik tombol **"Terapkan ke Bab ${activeContext.chapterNumber}"** di bawah pesan ini bila Anda setuju—versi lama tetap aman tersimpan di **Riwayat Versi**.`,
                    suggestedApply: {
                        targetType: 'chapter',
                        chapterNumber: activeContext.chapterNumber,
                        label: `Terapkan ke Bab ${activeContext.chapterNumber}`,
                        content: enhanced
                    }
                };
            }
            if (/kerangka|alur|proporsi|subbab/.test(msg)) {
                return {
                    text: `**Evaluasi Alur Kerangka (Mode Demo):**\nStruktur buku *${judul}* sudah bergerak logis dari:\n1. **Diagnosis masalah** (mengapa sibuk semu merugikan),\n2. **Pemahaman cara kerja pikiran & lingkungan**,\n3. **Metode inti & eksekusi praktis**,\n4. **Evaluasi & keberlanjutan jangka panjang**.\n\n*Saran perbaikan:* Anda dapat mengklik tombol **Edit Langsung** di atas tampilan kerangka untuk menambah, memindah, atau menyisipkan bab studi kasus lokal Indonesia.`,
                    suggestedApply: null
                };
            }
            return {
                text: `*(Mode Demo)* Masukan Anda terkait **"${userMessage.slice(0, 100)}"** sangat relevan untuk memperkuat kualitas *${judul}*.\n\nDi Mode Demo tanpa API Key, Anda dapat mencoba perintah cepat seperti:\n- *"Berikan 5 alternatif judul"*\n- *"Pertajam USP buku ini"*\n- *"Buatkan blurb sampul belakang"*\n- *"Revisi bab ini agar lebih hangat"*\n- *"Cek fakta & verifikasi"*\n- *"Cek kesiapan terbit"*\n\nUntuk respons AI generatif bebas tanpa batas template, masukkan **Gemini API Key** di menu Pengaturan (ikon roda gigi).`,
                suggestedApply: null
            };
        }
    };

    /* ----------------------------------------------------------------------
       5. MULTI-FORMAT EXPORTER (.DOC, PRINT/PDF, .MD, .TXT, PROPOSAL .DOC)
       Sinkronisasi Tata Letak MS Word (.doc) & Pratinjau Cetak / PDF
       Fix v2: Bebas bug pewarisan page-break MS Word, header/footer bersih, tanpa BOM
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

        escapeCssString(str) {
            return String(str || '')
                .replace(/\\/g, '\\\\')
                .replace(/"/g, '\\"')
                .replace(/\r?\n/g, ' ');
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
                    code: 'A5',
                    widthCm: '14.8',
                    cssSize: '14.8cm 21cm',
                    margin: '1.8cm 1.6cm 1.8cm 2cm',
                    titleBoxHeight: '400pt',
                    copyrightPadTop: '120pt',
                    bodyFontPt: 10.5,
                    label: 'A5 (14,8 × 21 cm — Standar Populer)'
                };
            }
            if (paperSize === 'UNESCO') {
                return {
                    code: 'UNESCO',
                    widthCm: '15.5',
                    cssSize: '15.5cm 23cm',
                    margin: '2cm 1.8cm 2cm 2.2cm',
                    titleBoxHeight: '440pt',
                    copyrightPadTop: '150pt',
                    bodyFontPt: 10.5,
                    label: 'UNESCO (15,5 × 23 cm — Standar Nonfiksi)'
                };
            }
            return {
                code: 'A4',
                widthCm: '21',
                cssSize: '21cm 29.7cm',
                margin: '2.54cm',
                titleBoxHeight: '560pt',
                copyrightPadTop: '220pt',
                bodyFontPt: 11,
                label: 'A4 (21 × 29,7 cm — Draf Redaksi)'
            };
        },

        getExportTypography(prefs, dims) {
            const safeFont = String((prefs && prefs.fontFamily) || 'Times New Roman').replace(/['"<>]/g, '');
            const lineMult = Math.max(1.0, Math.min(2.5, parseFloat((prefs && prefs.lineSpacing) || '1.5') || 1.5));
            const bodyPt = dims.bodyFontPt;
            // Satuan absolut pt agar spasi baris MS Word & PDF Browser identik dan tidak terpotong
            const linePt = Math.max(bodyPt + 2, Math.round(bodyPt * lineMult * 10) / 10);
            return {
                font: safeFont,
                bodyPt,
                lineMult,
                linePt
            };
        },

        convertCheckboxesForWord(html) {
            return String(html || '')
                .replace(/<input[^>]*type="checkbox"[^>]*checked[^>]*>/gi, '&#9745; ')
                .replace(/<input[^>]*type="checkbox"[^>]*>/gi, '&#9744; ');
        },

        buildFrontMatterBlocks(project, dims, ordered) {
            const bd = project.bookData || {};
            const prefs = project.exportPrefs || {};
            const safeJudul = PENAAI_UTILS.escapeHtml(bd.judul || 'Naskah Buku');
            const safeSub = PENAAI_UTILS.escapeHtml(bd.subjudul || '');
            const safePenulis = PENAAI_UTILS.escapeHtml(bd.penulis || 'Penulis');
            const safePenerbit = PENAAI_UTILS.escapeHtml(bd.penerbit || 'Draf Naskah (PenaAI 76)');
            const safeKota = PENAAI_UTILS.escapeHtml(bd.kotaTerbit || '');
            const safeTahun = PENAAI_UTILS.escapeHtml(bd.tahunTerbit || String(new Date().getFullYear()));
            const safeIsbn = PENAAI_UTILS.escapeHtml(bd.isbn || '-');
            const safeKategori = PENAAI_UTILS.escapeHtml(bd.kategori || 'NONFIKSI');

            const blocks = [];

            if (prefs.includeTitlePage !== false) {
                blocks.push(`
                    <table class="title-layout" width="100%" border="0" cellspacing="0" cellpadding="0" style="height:${dims.titleBoxHeight}; border-collapse:collapse; border:none;">
                        <tr>
                            <td align="center" valign="middle" style="text-align:center; padding:24pt 16pt; border:none;">
                                <p style="font-size:9.5pt; letter-spacing:2pt; color:#64748b; text-transform:uppercase; text-align:center; margin:0 0 24pt 0; line-height:14pt; mso-line-height-rule:at-least;">${safeKategori}</p>
                                <p style="font-size:24pt; font-weight:bold; color:#0f172a; margin:0 0 10pt 0; line-height:30pt; mso-line-height-rule:at-least; text-align:center;">${safeJudul.toUpperCase()}</p>
                                ${safeSub
                                    ? `<p style="font-size:13pt; font-style:italic; color:#334155; margin:0 0 42pt 0; line-height:18pt; mso-line-height-rule:at-least; text-align:center;">${safeSub}</p>`
                                    : '<p style="margin:0 0 36pt 0; text-align:center;">&nbsp;</p>'}
                                <p style="font-size:13pt; font-weight:bold; color:#1e293b; margin:24pt 0 0 0; line-height:18pt; mso-line-height-rule:at-least; text-align:center;">${safePenulis}</p>
                                <p style="font-size:9.5pt; color:#64748b; margin:36pt 0 0 0; line-height:14pt; mso-line-height-rule:at-least; text-align:center;">${safePenerbit}<br>${safeKota}${safeKota ? ', ' : ''}${safeTahun}</p>
                            </td>
                        </tr>
                    </table>`);
            }

            if (prefs.includeCopyrightPage !== false) {
                blocks.push(`
                    <div style="padding-top:${dims.copyrightPadTop}; font-size:9.5pt; color:#334155; line-height:14pt; mso-line-height-rule:at-least;">
                        <p style="font-weight:bold; font-size:11pt; margin:0 0 4pt 0; text-align:left; line-height:15pt; mso-line-height-rule:at-least;">${safeJudul}</p>
                        ${safeSub ? `<p style="font-style:italic; margin:0 0 10pt 0; text-align:left; line-height:14pt; mso-line-height-rule:at-least;">${safeSub}</p>` : ''}
                        <p style="margin:0 0 8pt 0; text-align:left; line-height:14pt; mso-line-height-rule:at-least;">Hak Cipta &copy; ${safeTahun} oleh ${safePenulis}<br>
                        Hak cipta dilindungi undang-undang. Dilarang memperbanyak sebagian atau seluruh isi buku ini tanpa izin tertulis dari penulis/penerbit.</p>
                        <p style="margin:8pt 0; text-align:left; line-height:14pt; mso-line-height-rule:at-least;">
                            <strong>Penerbit:</strong> ${safePenerbit}<br>
                            <strong>Kota / Tahun:</strong> ${safeKota || '-'}, ${safeTahun}<br>
                            <strong>ISBN:</strong> ${safeIsbn}<br>
                            <strong>Kategori:</strong> ${safeKategori}
                        </p>
                        <p style="margin:10pt 0 0 0; font-size:8.5pt; color:#64748b; text-align:left; line-height:12.5pt; mso-line-height-rule:at-least;"><em>Disusun dengan bantuan studio naskah PenaAI 76. Seluruh fakta, kutipan, dan rujukan akhir menjadi tanggung jawab verifikasi penulis sebelum naik cetak.</em></p>
                    </div>`);
            }

            if (prefs.includeToc !== false) {
                let tocItems = '';
                ordered.forEach(item => {
                    tocItems += `<li style="margin:0 0 5pt 0; border-bottom:1px dotted #cbd5e1; padding-bottom:2pt; text-align:left; list-style:none;">${PENAAI_UTILS.escapeHtml(item.title)}</li>`;
                });
                blocks.push(`
                    <div>
                        <h1 style="font-size:16.5pt; text-align:center; margin:0 0 16pt 0;">DAFTAR ISI</h1>
                        <ul style="list-style:none; padding-left:0; margin:0;">${tocItems}</ul>
                    </div>`);
            }

            return blocks;
        },

        buildWordDoc(project) {
            const bd = project.bookData || {};
            const prefs = project.exportPrefs || {};
            const dims = this.getPageDims(prefs.paperSize || 'A5');
            const typo = this.getExportTypography(prefs, dims);
            const headerLabel = prefs.headerText || bd.judul || 'Naskah Buku';
            const safeJudul = PENAAI_UTILS.escapeHtml(bd.judul || 'Naskah Buku');

            const ordered = this.ensureFinalOrder(project).filter(i => i.included);
            if (!ordered.length) throw new Error('Belum ada bagian naskah yang dipilih untuk diekspor.');

            // Gabungkan Front Matter + Isi dengan pemisah halaman tunggal khusus Word (TIDAK pada div pembungkus)
            const allPages = this.buildFrontMatterBlocks(project, dims, ordered);

            ordered.forEach(item => {
                const sec = this.resolveSectionObject(project, item);
                if (!sec) return;
                let secHtml = PENAAI_UTILS.getSectionHtml(sec, {
                    highlightVerify: !prefs.stripVerifyTags,
                    stripVerify: !!prefs.stripVerifyTags
                });
                secHtml = this.convertCheckboxesForWord(secHtml);
                secHtml = secHtml.replace(/class="verify-badge"[^>]*>/gi, 'style="background:#fef3c7; color:#92400e; font-weight:bold; font-size:8.5pt;">');
                secHtml = secHtml.replace(/class="callout-box callout-case"/gi, 'style="background:#ecfdf5; border-left:3.5pt solid #059669; padding:7pt 11pt; margin:9pt 0;"');
                secHtml = secHtml.replace(/class="callout-box callout-warning"/gi, 'style="background:#fffbeb; border-left:3.5pt solid #d97706; padding:7pt 11pt; margin:9pt 0;"');
                secHtml = secHtml.replace(/class="callout-box"/gi, 'style="background:#eff6ff; border-left:3.5pt solid #2563eb; padding:7pt 11pt; margin:9pt 0;"');
                secHtml = secHtml.replace(/<blockquote\b[^>]*>/gi, '<blockquote style="border-left:3pt solid #2563eb; background:#f8fafc; padding:7pt 11pt; margin:9pt 12pt; font-style:italic; color:#334155;">');
                secHtml = secHtml.replace(/<table\b[^>]*>/gi, '<table class="content-table" border="1" cellspacing="0" cellpadding="5" style="border-collapse:collapse; width:100%; margin:9pt 0; font-size:9.5pt;">');
                allPages.push(secHtml);
            });

            // Pemisah halaman tunggal (BUKAN di div pembungkus) agar MS Word tidak mewariskan page-break ke tiap <p>/<li>
            const pageBreakTag = '<br clear="all" style="page-break-before:always; mso-special-character:line-break;" />';
            const pagesHtml = allPages.join('\n' + pageBreakTag + '\n');

            // Header & footer bersih langsung memakai mso-element
            const headerFooterXml = prefs.includePageNumbers !== false ? `
    <div style="mso-element:header" id="fh1"><p style="margin:0; font-size:1pt;">&nbsp;</p></div>
    <div style="mso-element:footer" id="ff1"><p style="margin:0; font-size:1pt;">&nbsp;</p></div>
    <div style="mso-element:header" id="h1">
        <p style="font-size:8.5pt; color:#64748b; text-align:right; font-family:'${typo.font}', Georgia, serif; border-bottom:0.5pt solid #e2e8f0; padding-bottom:2pt; margin:0; line-height:11pt;">${PENAAI_UTILS.escapeHtml(headerLabel)}</p>
    </div>
    <div style="mso-element:footer" id="f1">
        <p style="font-size:9pt; color:#64748b; text-align:center; font-family:'${typo.font}', Georgia, serif; margin:0; line-height:11pt;"><!--[if supportFields]><span style='mso-element:field-begin'></span> PAGE <span style='mso-element:field-separator'></span><![endif]-->1<!--[if supportFields]><span style='mso-element:field-end'></span><![endif]--></p>
    </div>` : '';

            const fullHtml = `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
<head>
<meta charset='utf-8'>
<title>${safeJudul}</title>
<style>
    @page { size: ${dims.cssSize}; margin: ${dims.margin}; mso-page-orientation: portrait; }
    @page Section1 {
        size: ${dims.cssSize};
        margin: ${dims.margin};
        mso-header-margin: 0.9cm;
        mso-footer-margin: 0.9cm;
        ${prefs.includePageNumbers !== false ? 'mso-title-page: yes; mso-first-header: fh1; mso-first-footer: ff1; mso-header: h1; mso-footer: f1;' : ''}
    }
    div.Section1 { page: Section1; }
    body { font-family: '${typo.font}', Georgia, serif; font-size: ${typo.bodyPt}pt; line-height: ${typo.linePt}pt; color: #1f2937; }
    h1 { font-size: 16.5pt; font-weight: bold; color: #0f172a; margin-top: 0; margin-bottom: 12pt; line-height: 22pt; mso-line-height-rule: at-least; border-bottom: 1pt solid #cbd5e1; padding-bottom: 5pt; }
    h2 { font-size: 13pt; font-weight: bold; color: #1e293b; margin-top: 14pt; margin-bottom: 6pt; line-height: 18pt; mso-line-height-rule: at-least; }
    h3 { font-size: 11pt; font-weight: bold; font-style: italic; color: #334155; margin-top: 11pt; margin-bottom: 4pt; line-height: 15.5pt; mso-line-height-rule: at-least; }
    p { margin-top: 0; margin-bottom: 8pt; text-align: justify; line-height: ${typo.linePt}pt; mso-line-height-rule: exactly; }
    ul, ol { margin-top: 0; margin-bottom: 8pt; padding-left: 18pt; }
    li { margin-bottom: 3pt; text-align: justify; line-height: ${typo.linePt}pt; mso-line-height-rule: exactly; }
    hr { border: none; border-top: 0.75pt solid #cbd5e1; margin: 10pt 0; }
    table.content-table td, table.content-table th { border: 0.75pt solid #cbd5e1; padding: 4.5pt 6pt; text-align: left; vertical-align: top; line-height: 13.5pt; mso-line-height-rule: at-least; }
    table.content-table th { background-color: #f1f5f9; font-weight: bold; }
    table.title-layout td { border: none; }
</style>
</head>
<body>
<div class="Section1">
    ${pagesHtml}
</div>
${headerFooterXml}
</body>
</html>`;

            const safeFile = PENAAI_UTILS.slugifyFilename(bd.judul || project.name);
            // Tanpa BOM agar tidak memicu halaman kosong pertama pada pembaca dokumen tertentu
            this.downloadBlob(fullHtml, `Naskah_${safeFile}.doc`, 'application/msword;charset=utf-8');
        },

        buildPrintHtml(project) {
            const bd = project.bookData || {};
            const prefs = project.exportPrefs || {};
            const dims = this.getPageDims(prefs.paperSize || 'A5');
            const typo = this.getExportTypography(prefs, dims);
            const ordered = this.ensureFinalOrder(project).filter(i => i.included);
            if (!ordered.length) throw new Error('Belum ada bagian naskah yang dipilih untuk dicetak/PDF.');

            const safeJudul = PENAAI_UTILS.escapeHtml(bd.judul || 'Naskah Buku');
            const headerLabel = prefs.headerText || bd.judul || 'Naskah Buku';
            const cssHeaderText = this.escapeCssString(headerLabel);

            // Struktur halaman identik dengan buildWordDoc (termasuk Halaman Hak Cipta & Daftar Isi)
            const allPages = this.buildFrontMatterBlocks(project, dims, ordered);

            ordered.forEach(item => {
                const sec = this.resolveSectionObject(project, item);
                if (!sec) return;
                let html = PENAAI_UTILS.getSectionHtml(sec, {
                    highlightVerify: !prefs.stripVerifyTags,
                    stripVerify: !!prefs.stripVerifyTags
                });
                html = this.convertCheckboxesForWord(html);
                allPages.push(html);
            });

            const pagesHtml = allPages.map((block, idx) => {
                const cls = idx === 0 ? 'book-page first-page' : 'book-page';
                return `<section class="${cls}">${block}</section>`;
            }).join('\n');

            const pageMarginBoxes = prefs.includePageNumbers !== false ? `
        @top-right {
            content: "${cssHeaderText}";
            font-family: '${typo.font}', Georgia, serif;
            font-size: 8.5pt;
            color: #64748b;
        }
        @bottom-center {
            content: counter(page);
            font-family: '${typo.font}', Georgia, serif;
            font-size: 9pt;
            color: #64748b;
        }` : '';

            return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<title>${safeJudul} - Pratinjau Cetak / PDF</title>
<style>
    @page {
        size: ${dims.cssSize};
        margin: ${dims.margin};
        ${pageMarginBoxes}
    }
    @page :first {
        @top-right { content: none; }
        @bottom-center { content: none; }
    }
    * { box-sizing: border-box; }
    body {
        font-family: '${typo.font}', Georgia, serif;
        font-size: ${typo.bodyPt}pt;
        line-height: ${typo.linePt}pt;
        color: #1f2937;
        margin: 0 auto;
        max-width: ${dims.widthCm}cm;
        padding: 1.25rem;
        background: #ffffff;
    }
    .toolbar-print {
        background: #1e3a8a;
        color: #fff;
        padding: 12px 16px;
        border-radius: 8px;
        margin-bottom: 24px;
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
        font-family: system-ui, -apple-system, sans-serif;
        font-size: 12.5px;
        line-height: 1.45;
    }
    .toolbar-print button {
        background: #fff;
        color: #1e3a8a;
        border: none;
        padding: 8px 14px;
        border-radius: 6px;
        font-weight: 700;
        cursor: pointer;
        flex-shrink: 0;
    }
    .book-page { page-break-before: always; break-before: page; }
    .book-page.first-page { page-break-before: auto; break-before: auto; }
    h1 { font-size: 16.5pt; font-weight: bold; color: #0f172a; margin: 0 0 12pt 0; line-height: 22pt; border-bottom: 1pt solid #cbd5e1; padding-bottom: 5pt; }
    h2 { font-size: 13pt; font-weight: bold; color: #1e293b; margin: 14pt 0 6pt 0; line-height: 18pt; }
    h3 { font-size: 11pt; font-weight: bold; font-style: italic; color: #334155; margin: 11pt 0 4pt 0; line-height: 15.5pt; }
    p { text-align: justify; margin: 0 0 8pt 0; line-height: ${typo.linePt}pt; }
    ul, ol { margin: 0 0 8pt 0; padding-left: 18pt; }
    li { margin-bottom: 3pt; text-align: justify; line-height: ${typo.linePt}pt; }
    hr { border: none; border-top: 0.75pt solid #cbd5e1; margin: 10pt 0; }
    blockquote { border-left: 3pt solid #2563eb; background: #f8fafc; padding: 7pt 11pt; margin: 9pt 12pt; font-style: italic; color: #334155; }
    blockquote p:last-child { margin-bottom: 0; }
    .callout-box { border-left: 3.5pt solid #2563eb; background: #eff6ff; padding: 7pt 11pt; margin: 9pt 0; border-radius: 3px; }
    .callout-box.callout-case { border-left-color: #059669; background: #ecfdf5; }
    .callout-box.callout-warning { border-left-color: #d97706; background: #fffbeb; }
    .verify-badge { background: #fef3c7; color: #92400e; padding: 1px 4px; border-radius: 3px; font-size: 8.5pt; font-weight: bold; }
    table { width: 100%; border-collapse: collapse; margin: 9pt 0; font-size: 9.5pt; }
    table:not(.title-layout) th, table:not(.title-layout) td { border: 0.75pt solid #cbd5e1; padding: 4.5pt 6pt; text-align: left; vertical-align: top; line-height: 13.5pt; }
    table:not(.title-layout) th { background: #f1f5f9; font-weight: bold; }
    table.title-layout td { border: none; }
    @media print {
        .toolbar-print { display: none !important; }
        body { padding: 0; max-width: none; margin: 0; }
    }
</style>
</head>
<body>
    <div class="toolbar-print">
        <div>
            <strong>Pratinjau Siap Cetak — ${PENAAI_UTILS.escapeHtml(dims.label)}</strong><br>
            <span>Di dialog cetak: pilih <strong>Simpan sebagai PDF</strong>, atur <strong>Margin: Default</strong> &amp; <strong>Skala: 100%</strong> agar jumlah halaman sinkron dengan MS Word.</span>
        </div>
        <button onclick="window.print()">Cetak / Simpan PDF</button>
    </div>
    ${pagesHtml}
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
            const prefs = project.exportPrefs || {};
            const ordered = this.ensureFinalOrder(project);
            let totalWords = 0;
            ordered.forEach(i => {
                const sec = this.resolveSectionObject(project, i);
                if (sec) totalWords += PENAAI_UTILS.countWords(PENAAI_UTILS.getSectionPlainText(sec));
            });
            const estPages = PENAAI_UTILS.estimatePages(totalWords, prefs.wordsPerPage || 275);
            const blurbSec = project.backMatter ? project.backMatter.blurb : null;
            const blurbHtml = blurbSec && (blurbSec.content || blurbSec.htmlOverride)
                ? PENAAI_UTILS.getSectionHtml(blurbSec, { highlightVerify: false })
                : `<p><em>${PENAAI_UTILS.escapeHtml(bd.deskripsi || 'Lengkapi sinopsis buku di bagian Blurb Sampul Belakang.')}</em></p>`;
            const outlineHtml = project.outlineContent
                ? PENAAI_UTILS.renderMarkdown(project.outlineContent, { highlightVerify: false })
                : '<p><em>Kerangka belum dibuat.</em></p>';
            const firstChap = project.chapters.find(c => c && (c.content || c.htmlOverride));
            const sampleHtml = firstChap
                ? PENAAI_UTILS.getSectionHtml(firstChap, { highlightVerify: false })
                : '<p><em>Belum ada bab sampel tertulis.</em></p>';

            const pageBreakTag = '<br clear="all" style="page-break-before:always; mso-special-character:line-break;" />';

            const html = `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word'>
<head><meta charset='utf-8'><title>Proposal Penerbit - ${PENAAI_UTILS.escapeHtml(bd.judul || 'Buku')}</title>
<style>
    @page { size: 21cm 29.7cm; margin: 2.2cm; }
    body { font-family: 'Calibri', Arial, sans-serif; font-size: 11pt; line-height: 16.5pt; color: #1f2937; }
    h1 { font-size: 18pt; color: #1e3a8a; border-bottom: 2pt solid #2563eb; padding-bottom: 4pt; }
    h2 { font-size: 13pt; color: #1e293b; margin-top: 16pt; }
    p { margin-top: 0; margin-bottom: 8pt; line-height: 16.5pt; mso-line-height-rule: exactly; }
    table { width: 100%; border-collapse: collapse; margin: 10pt 0; }
    th, td { border: 1px solid #cbd5e1; padding: 6pt 8pt; text-align: left; vertical-align: top; }
    th { background: #eff6ff; width: 32%; font-weight: bold; }
</style></head>
<body>
    <p style="font-size:9pt; color:#64748b; text-transform:uppercase; letter-spacing:1.5pt;">PROPOSAL PENERBITAN BUKU NONFIKSI</p>
    <h1>${PENAAI_UTILS.escapeHtml(bd.judul || 'Judul Buku')}</h1>
    ${bd.subjudul ? `<p style="font-size:13pt; font-style:italic; color:#334155;">${PENAAI_UTILS.escapeHtml(bd.subjudul)}</p>` : ''}

    <h2>1. Identitas &amp; Spesifikasi Naskah</h2>
    <table>
        <tr><th>Judul / Subjudul</th><td>${PENAAI_UTILS.escapeHtml(bd.judul || '-')} ${bd.subjudul ? '— ' + PENAAI_UTILS.escapeHtml(bd.subjudul) : ''}</td></tr>
        <tr><th>Nama Penulis</th><td>${PENAAI_UTILS.escapeHtml(bd.penulis || '-')}</td></tr>
        <tr><th>Kategori / Tema</th><td>${PENAAI_UTILS.escapeHtml(bd.kategori || '-')} / ${PENAAI_UTILS.escapeHtml(bd.tema || '-')}</td></tr>
        <tr><th>Target Pembaca</th><td>${PENAAI_UTILS.escapeHtml(bd.targetPembaca || '-')}</td></tr>
        <tr><th>Gaya &amp; Kedalaman</th><td>${PENAAI_UTILS.escapeHtml(bd.gayaPenulisan || '-')} | ${PENAAI_UTILS.escapeHtml(bd.sudutPandang || '-')} | ${PENAAI_UTILS.escapeHtml(bd.kedalaman || '-')}</td></tr>
        <tr><th>Target Jumlah Bab / Halaman</th><td>${PENAAI_UTILS.escapeHtml(bd.estimasiBab)} bab / ± ${PENAAI_UTILS.escapeHtml(bd.estimasiHalaman)} halaman (${PENAAI_UTILS.escapeHtml(prefs.paperSize || 'A5')})</td></tr>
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
    <table>
        <tr><th>Judul Buku Pembanding</th><th>Kelebihan Buku Pembanding</th><th>Celah yang Diisi Buku Ini</th></tr>
        <tr><td>[Buku Kompetitor 1]</td><td>[Kelebihan]</td><td>[Nilai beda Anda]</td></tr>
        <tr><td>[Buku Kompetitor 2]</td><td>[Kelebihan]</td><td>[Nilai beda Anda]</td></tr>
    </table>

    <h2>6. Profil Penulis &amp; Rencana Promosi</h2>
    <p>${PENAAI_UTILS.escapeHtml(bd.bioPenulis || 'Lengkapi biografi singkat, kredibilitas, pengalaman, dan basis pembaca/komunitas penulis.')}</p>

    ${pageBreakTag}
    <h2>7. Kerangka Lengkap / Daftar Isi</h2>
    ${outlineHtml}

    ${pageBreakTag}
    <h2>8. Contoh Sampel Naskah</h2>
    ${sampleHtml}
</body></html>`;
            const safeFile = PENAAI_UTILS.slugifyFilename(bd.judul || project.name);
            this.downloadBlob(html, `Proposal_Penerbit_${safeFile}.doc`, 'application/msword;charset=utf-8');
        }
    };

    // Expose cleanly to window
    global.PENAAI_CONSTANTS = PENAAI_CONSTANTS;
    global.PENAAI_UTILS = PENAAI_UTILS;
    global.PENAAI_STORAGE = PENAAI_STORAGE;
    global.PENAAI_DEMO = PENAAI_DEMO;
    global.PENAAI_EXPORT = PENAAI_EXPORT;
})(window);
