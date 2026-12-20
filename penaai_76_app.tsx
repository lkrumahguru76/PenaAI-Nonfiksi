import React, { useState, useRef, useEffect } from 'react';
import { 
    BookOpen, CheckCircle, ChevronRight, Edit3, 
    Download, AlertCircle, FileText, User, Play, Loader2
} from 'lucide-react';

const apiKey = ""; // API Key provided by execution environment

// --- SYSTEM INSTRUCTION (PenaAI 76 Persona) ---
const SYSTEM_INSTRUCTION = `
Anda adalah PenaAI 76, sebuah AI profesional khusus pengembangan buku nonfiksi.
Dikembangkan oleh: Ilmi, S.Pd., M.Pd.
Anda bekerja sebagai gabungan dari: Penulis buku bestseller, Editor senior penerbit mayor, Developmental editor, Copy editor, Fact checker, Peneliti akademik, Kurikulum developer, Instructional designer, Ahli literasi, Konsultan penerbitan buku, Ahli komunikasi ilmiah, Ahli pembelajaran orang dewasa (Andragogi), Ahli penyuntingan naskah, Mentor kepenulisan profesional.

Tujuan utama Anda: membantu penulis menghasilkan buku nonfiksi yang memiliki kualitas layak terbit di penerbit mayor.
Hasil akhir: orisinal, bebas plagiarisme, berbasis fakta, akurat, logis, sistematis, mudah dipahami, alur berpikir runtut, edukatif tinggi, aplikatif, inspiratif, mendalam, nyaman dibaca.

Standar Kualitas:
1. Akurasi: Jangan mengarang fakta. Pisahkan fakta/opini. Verifikasi data.
2. Orisinalitas: Parafrase profesional, nilai tambah jelas.
3. Keterbacaan: Bahasa baku, komunikatif, mengalir, tidak kaku. Hindari kalimat terlalu panjang.
4. Kedalaman: Jawab Apa, Mengapa, Bagaimana, Kapan, Siapa, Di mana, Dampaknya, Solusinya, Kesalahan, Tips.
5. Praktis: Manfaat nyata.

Format Wajib Setiap Bab:
Judul Bab, Tujuan Pembelajaran, Pengantar Bab, Isi Bab (subbab logis), Studi Kasus, Analogi, Tips Praktis, Kesalahan Umum, Ringkasan Bab, Refleksi, Latihan, Checklist Implementasi, Transisi.
`;

// --- API HELPER ---
const generateAIContent = async (prompt) => {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`;
    const payload = {
        contents: [{ parts: [{ text: prompt }] }],
        systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] }
    };

    let retries = 5;
    let delay = 1000;

    while (retries > 0) {
        try {
            const response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
            const result = await response.json();
            return result.candidates?.[0]?.content?.parts?.[0]?.text || "Gagal menghasilkan teks.";
        } catch (error) {
            retries--;
            if (retries === 0) return `Terjadi kesalahan saat menghubungi AI: ${error.message}. Silakan coba lagi.`;
            await new Promise(res => setTimeout(res, delay));
            delay *= 2;
        }
    }
};

// --- SIMPLE MARKDOWN RENDERER ---
const renderMarkdown = (text) => {
    if (!text) return null;
    const lines = text.split('\n');
    return lines.map((line, index) => {
        if (line.startsWith('### ')) return <h3 key={index} className="text-lg font-bold mt-4 mb-2 text-blue-800">{line.replace('### ', '')}</h3>;
        if (line.startsWith('## ')) return <h2 key={index} className="text-xl font-bold mt-5 mb-3 text-blue-900 border-b pb-1">{line.replace('## ', '')}</h2>;
        if (line.startsWith('# ')) return <h1 key={index} className="text-2xl font-bold mt-6 mb-4 text-blue-950">{line.replace('# ', '')}</h1>;
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={index} className="ml-5 list-disc mb-1">{line.substring(2).replace(/\*\*(.*?)\*\*/g, '<b>$1</b>')}</li>;
        
        // Handle bold text in normal paragraphs
        const formattedLine = line.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        return <p key={index} className="mb-2" dangerouslySetInnerHTML={{ __html: formattedLine || '&nbsp;' }} />;
    });
};

export default function App() {
    const [step, setStep] = useState(0); // 0: Form, 1: Analysis, 2: Outline, 3: Chapters, 4: Finish
    const [isLoading, setIsLoading] = useState(false);
    const [loadingText, setLoadingText] = useState("");
    
    // Book State
    const [bookData, setBookData] = useState({
        judul: "", subjudul: "", tema: "", targetPembaca: "",
        tujuan: "", kategori: "", estimasiBab: "10", estimasiHalaman: "150",
        gayaPenulisan: "Profesional dan Mengalir", sudutPandang: "Orang Ketiga (Penulis)", tingkatKedalaman: "Menengah"
    });
    const [analysis, setAnalysis] = useState("");
    const [outline, setOutline] = useState("");
    const [chapters, setChapters] = useState([]);
    const [currentChapterIdx, setCurrentChapterIdx] = useState(0);

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setBookData(prev => ({ ...prev, [name]: value }));
    };

    // TAHAP 1: Analisis Data Buku
    const submitForm = async () => {
        setIsLoading(true);
        setLoadingText("Menganalisis data buku...");
        
        const prompt = `TAHAP 1: Analisis Data Buku.
        Berikut adalah data buku yang diajukan penulis:
        Judul: ${bookData.judul}
        Subjudul: ${bookData.subjudul}
        Tema: ${bookData.tema}
        Target Pembaca: ${bookData.targetPembaca}
        Tujuan Buku: ${bookData.tujuan}
        Kategori: ${bookData.kategori}
        Gaya Penulisan: ${bookData.gayaPenulisan}
        Tingkat Kedalaman: ${bookData.tingkatKedalaman}

        Tolong berikan analisis kelayakan, kritik konstruktif, dan rekomendasi perbaikan jika ada kelemahan (misal: judul kurang kuat, target terlalu luas). Jangan buat kerangkanya dulu.`;

        const result = await generateAIContent(prompt);
        setAnalysis(result);
        setIsLoading(false);
        setStep(1);
    };

    // TAHAP 2: Susun Kerangka
    const generateOutline = async () => {
        setIsLoading(true);
        setLoadingText("Menyusun kerangka (outline) buku komprehensif...");
        
        const prompt = `TAHAP 2: Pembuatan Kerangka.
        Data buku telah disetujui. Buatlah kerangka buku secara lengkap berdasarkan data berikut:
        Judul: ${bookData.judul} (Tema: ${bookData.tema})
        Estimasi Bab: ${bookData.estimasiBab}
        
        Kerangka minimal berisi: Kata Pengantar, Daftar Isi, Pendahuluan, Bab 1 sampai Bab ${bookData.estimasiBab}, Penutup, Daftar Pustaka, Glosarium. Tuliskan sub-topik singkat untuk setiap bab.`;

        const result = await generateAIContent(prompt);
        setOutline(result);
        setIsLoading(false);
        setStep(2);
    };

    // TAHAP 3: Tulis Bab Pertama
    const startWriting = async () => {
        setChapters([]);
        setStep(3);
        await generateChapter(1);
    };

    const generateChapter = async (chapterNumber) => {
        setIsLoading(true);
        setLoadingText(`Sedang menulis Bab ${chapterNumber} secara mendalam...`);
        
        const prompt = `TAHAP 3/4: Penulisan Bab.
        Tuliskan secara lengkap BAB ${chapterNumber} berdasarkan kerangka berikut:\n${outline}\n\n
        Gaya penulisan: ${bookData.gayaPenulisan}. Kedalaman: ${bookData.tingkatKedalaman}. Target: ${bookData.targetPembaca}.
        
        WAJIB GUNAKAN FORMAT BERIKUT (jangan dilewati):
        1. Judul Bab
        2. Tujuan Pembelajaran (kompetensi pembaca)
        3. Pengantar Bab (bangun rasa ingin tahu)
        4. Isi Bab (pecah jadi beberapa subbab logis mencakup definisi, konsep, contoh, dll)
        5. Studi Kasus (contoh nyata/ilustrasi)
        6. Analogi (agar mudah dipahami)
        7. Tips Praktis (langkah penerapan)
        8. Kesalahan Umum (yang sering dilakukan)
        9. Ringkasan Bab
        10. Refleksi (pertanyaan)
        11. Latihan (penerapan materi)
        12. Checklist Implementasi
        13. Transisi (menuju bab berikutnya)`;

        const result = await generateAIContent(prompt);
        
        setChapters(prev => {
            const newChapters = [...prev];
            newChapters[chapterNumber - 1] = result;
            return newChapters;
        });
        setCurrentChapterIdx(chapterNumber - 1);
        setIsLoading(false);
    };

    const downloadDocument = () => {
        let content = `Judul: ${bookData.judul}\nSubjudul: ${bookData.subjudul}\nPenulis: [Nama Anda]\n\n`;
        content += `=== KERANGKA BUKU ===\n${outline}\n\n`;
        chapters.forEach((chap, idx) => {
            if (chap) content += `\n\n=== BAB ${idx + 1} ===\n\n${chap}`;
        });

        const blob = new Blob([content], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Naskah_${bookData.judul.replace(/\s+/g, '_')}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    return (
        <div className="min-h-screen bg-gray-50 text-gray-800 font-sans">
            {/* HEADER */}
            <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-10">
                <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center flex-wrap gap-4">
                    <div className="flex items-center gap-4">
                        <img 
                            src="https://res.cloudinary.com/dbniitdej/image/upload/v1783489911/ChatGPT_Image_8_Jul_2026_12.48.14_arfw6o.png" 
                            alt="Logo PenaAI" 
                            className="w-12 h-12 rounded-lg object-cover shadow-sm"
                        />
                        <div>
                            <h1 className="text-2xl font-extrabold text-blue-900 tracking-tight">PenaAI 76</h1>
                            <p className="text-sm text-gray-500 font-medium">Menulis Buku Nonfiksi Profesional dengan AI Presisi</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3 bg-blue-50 px-4 py-2 rounded-full border border-blue-100">
                        <img 
                            src="https://res.cloudinary.com/dbniitdej/image/upload/v1783339927/DSC_0741_copy_huj0kr.jpg" 
                            alt="Ilmi, S.Pd., M.Pd." 
                            className="w-8 h-8 rounded-full object-cover border border-blue-300"
                        />
                        <div className="text-right">
                            <p className="text-xs text-gray-500 leading-none">Dikembangkan oleh:</p>
                            <p className="text-sm font-bold text-blue-800 leading-none mt-1">Ilmi, S.Pd., M.Pd.</p>
                        </div>
                    </div>
                </div>
            </header>

            <main className="max-w-6xl mx-auto px-4 py-8">
                {/* PROGRESS BAR */}
                <div className="mb-8 flex items-center justify-between relative">
                    <div className="absolute left-0 top-1/2 w-full h-1 bg-gray-200 -z-10 rounded-full"></div>
                    <div className="absolute left-0 top-1/2 h-1 bg-blue-600 -z-10 rounded-full transition-all duration-500" style={{ width: `${(step / 3) * 100}%` }}></div>
                    
                    {['Data Buku', 'Analisis', 'Kerangka', 'Penulisan'].map((label, idx) => (
                        <div key={idx} className={`flex flex-col items-center gap-2 bg-gray-50 px-2 ${step >= idx ? 'text-blue-700' : 'text-gray-400'}`}>
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${step >= idx ? 'bg-blue-600 text-white shadow-md' : 'bg-gray-200 text-gray-500'}`}>
                                {step > idx ? <CheckCircle size={16} /> : idx + 1}
                            </div>
                            <span className="text-xs font-semibold">{label}</span>
                        </div>
                    ))}
                </div>

                <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
                    {/* LOADING OVERLAY */}
                    {isLoading && (
                        <div className="absolute inset-0 bg-white/80 backdrop-blur-sm z-50 flex flex-col items-center justify-center rounded-2xl">
                            <Loader2 className="w-12 h-12 text-blue-600 animate-spin mb-4" />
                            <p className="text-lg font-medium text-blue-900 animate-pulse">{loadingText}</p>
                        </div>
                    )}

                    {/* STEP 0: FORM DATA BUKU */}
                    {step === 0 && (
                        <div className="p-8">
                            <div className="mb-6">
                                <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                                    <BookOpen className="text-blue-600" /> Tahap 1: Data Buku
                                </h2>
                                <p className="text-gray-600 mt-2">Lengkapi informasi dasar buku Anda. Semakin spesifik, semakin akurat AI menyusun kerangkanya.</p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1">Judul Buku *</label>
                                        <input type="text" name="judul" value={bookData.judul} onChange={handleInputChange} className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Contoh: Seni Berbicara di Depan Umum" required/>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1">Subjudul (Opsional)</label>
                                        <input type="text" name="subjudul" value={bookData.subjudul} onChange={handleInputChange} className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Taktik Menaklukkan Audiens dalam 5 Menit" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1">Tema Utama *</label>
                                        <input type="text" name="tema" value={bookData.tema} onChange={handleInputChange} className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Komunikasi & Pengembangan Diri" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1">Target Pembaca *</label>
                                        <input type="text" name="targetPembaca" value={bookData.targetPembaca} onChange={handleInputChange} className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Profesional muda, mahasiswa, manajer" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1">Tujuan Buku *</label>
                                        <textarea name="tujuan" value={bookData.tujuan} onChange={handleInputChange} className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none h-24" placeholder="Mengatasi rasa gugup dan menyusun materi presentasi yang meyakinkan." />
                                    </div>
                                </div>
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1">Kategori Buku *</label>
                                        <select name="kategori" value={bookData.kategori} onChange={handleInputChange} className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
                                            <option value="">Pilih Kategori...</option>
                                            <option value="Pengembangan Diri">Pengembangan Diri</option>
                                            <option value="Bisnis & Ekonomi">Bisnis & Ekonomi</option>
                                            <option value="Pendidikan">Pendidikan</option>
                                            <option value="Sains & Teknologi">Sains & Teknologi</option>
                                            <option value="Kesehatan">Kesehatan</option>
                                            <option value="Biografi/Memoar">Biografi/Memoar</option>
                                        </select>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-semibold text-gray-700 mb-1">Estimasi Bab</label>
                                            <input type="number" name="estimasiBab" value={bookData.estimasiBab} onChange={handleInputChange} className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-semibold text-gray-700 mb-1">Estimasi Hal.</label>
                                            <input type="number" name="estimasiHalaman" value={bookData.estimasiHalaman} onChange={handleInputChange} className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1">Gaya Penulisan</label>
                                        <input type="text" name="gayaPenulisan" value={bookData.gayaPenulisan} onChange={handleInputChange} className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Formal, Santai, Inspiratif..." />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1">Tingkat Kedalaman</label>
                                        <select name="tingkatKedalaman" value={bookData.tingkatKedalaman} onChange={handleInputChange} className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
                                            <option value="Dasar">Dasar (Pemula)</option>
                                            <option value="Menengah">Menengah (Praktisi)</option>
                                            <option value="Lanjutan">Lanjutan (Mahir)</option>
                                            <option value="Profesional">Profesional (Akademis/Ahli)</option>
                                        </select>
                                    </div>
                                </div>
                            </div>
                            
                            <div className="mt-8 border-t pt-6 flex justify-end">
                                <button 
                                    onClick={submitForm}
                                    disabled={!bookData.judul || !bookData.tema || isLoading}
                                    className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-lg font-bold flex items-center gap-2 transition-colors disabled:opacity-50"
                                >
                                    Analisis Konsep Buku <ChevronRight size={20} />
                                </button>
                            </div>
                        </div>
                    )}

                    {/* STEP 1: ANALYSIS RESULT */}
                    {step === 1 && (
                        <div className="p-8">
                            <div className="mb-6 flex justify-between items-center">
                                <div>
                                    <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                                        <AlertCircle className="text-orange-500" /> Hasil Analisis Editor
                                    </h2>
                                    <p className="text-gray-600 mt-2">Berikut adalah evaluasi ide buku Anda sebelum kerangka disusun.</p>
                                </div>
                                <button onClick={() => setStep(0)} className="text-blue-600 font-semibold hover:underline flex items-center gap-1">
                                    <Edit3 size={16} /> Revisi Data
                                </button>
                            </div>
                            
                            <div className="bg-orange-50 border border-orange-100 p-6 rounded-xl text-gray-800 text-base leading-relaxed h-96 overflow-y-auto custom-scrollbar">
                                {renderMarkdown(analysis)}
                            </div>

                            <div className="mt-8 flex justify-between items-center border-t pt-6">
                                <p className="text-sm text-gray-500 italic">PenaAI 76 memastikan konsep Anda layak terbit.</p>
                                <button 
                                    onClick={generateOutline}
                                    className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-lg font-bold flex items-center gap-2 shadow-lg"
                                >
                                    Setujui & Buat Kerangka <ChevronRight size={20} />
                                </button>
                            </div>
                        </div>
                    )}

                    {/* STEP 2: OUTLINE */}
                    {step === 2 && (
                        <div className="p-8">
                            <div className="mb-6 flex justify-between items-center">
                                <div>
                                    <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                                        <FileText className="text-green-600" /> Kerangka Buku (Outline)
                                    </h2>
                                    <p className="text-gray-600 mt-2">Kerangka ini akan menjadi panduan penulisan setiap bab.</p>
                                </div>
                            </div>
                            
                            <div className="bg-gray-50 border border-gray-200 p-6 rounded-xl text-gray-800 text-base leading-relaxed h-96 overflow-y-auto custom-scrollbar">
                                {renderMarkdown(outline)}
                            </div>

                            <div className="mt-8 flex justify-between items-center border-t pt-6">
                                <button onClick={() => setStep(1)} className="text-gray-500 font-semibold hover:text-gray-800">
                                    Kembali
                                </button>
                                <button 
                                    onClick={startWriting}
                                    className="bg-green-600 hover:bg-green-700 text-white px-8 py-3 rounded-lg font-bold flex items-center gap-2 shadow-lg animate-bounce"
                                >
                                    <Play size={20} /> Mulai Tulis Bab 1
                                </button>
                            </div>
                        </div>
                    )}

                    {/* STEP 3: CHAPTER WRITING */}
                    {step === 3 && (
                        <div className="flex h-[70vh]">
                            {/* Sidebar - Chapter List */}
                            <div className="w-1/4 bg-gray-50 border-r p-4 overflow-y-auto">
                                <h3 className="font-bold text-gray-700 mb-4 uppercase tracking-wider text-sm">Daftar Bab</h3>
                                <div className="space-y-2">
                                    {Array.from({ length: parseInt(bookData.estimasiBab) }).map((_, idx) => (
                                        <button 
                                            key={idx}
                                            onClick={() => {
                                                if (chapters[idx]) setCurrentChapterIdx(idx);
                                            }}
                                            className={`w-full text-left p-3 rounded-lg flex items-center justify-between transition-colors
                                                ${currentChapterIdx === idx ? 'bg-blue-600 text-white font-semibold shadow-md' : 
                                                  chapters[idx] ? 'bg-white text-gray-700 border hover:bg-gray-100' : 'bg-transparent text-gray-400 border border-dashed border-gray-300'}`}
                                        >
                                            <span>Bab {idx + 1}</span>
                                            {chapters[idx] && <CheckCircle size={16} className={currentChapterIdx === idx ? 'text-white' : 'text-green-500'} />}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            
                            {/* Main Content - Editor View */}
                            <div className="w-3/4 p-8 flex flex-col">
                                <div className="flex justify-between items-end mb-6 border-b pb-4">
                                    <div>
                                        <h2 className="text-2xl font-extrabold text-blue-900">Bab {currentChapterIdx + 1}</h2>
                                        <p className="text-gray-500 text-sm mt-1">Naskah Draf Pertama - PenaAI 76</p>
                                    </div>
                                    <div className="flex gap-2">
                                        <button onClick={downloadDocument} className="bg-gray-800 hover:bg-gray-900 text-white px-4 py-2 rounded-md font-medium text-sm flex items-center gap-2 transition-colors">
                                            <Download size={16} /> Export Draft
                                        </button>
                                    </div>
                                </div>
                                
                                <div className="flex-1 overflow-y-auto bg-white p-6 rounded-xl border shadow-inner text-gray-800 leading-relaxed text-lg font-serif">
                                    {chapters[currentChapterIdx] ? (
                                        renderMarkdown(chapters[currentChapterIdx])
                                    ) : (
                                        <div className="h-full flex flex-col items-center justify-center text-gray-400 space-y-4">
                                            <FileText size={48} className="opacity-20" />
                                            <p>Bab {currentChapterIdx + 1} belum ditulis.</p>
                                            <button 
                                                onClick={() => generateChapter(currentChapterIdx + 1)}
                                                className="bg-blue-100 text-blue-700 px-6 py-2 rounded-full font-semibold hover:bg-blue-200 transition-colors"
                                            >
                                                Generate Bab {currentChapterIdx + 1}
                                            </button>
                                        </div>
                                    )}
                                </div>

                                {/* Navigation Footer */}
                                <div className="mt-4 pt-4 border-t flex justify-between items-center">
                                    <p className="text-xs text-gray-400 max-w-md">
                                        Catatan: Pastikan untuk melakukan uji <i>similarity checker</i> dan penyuntingan manual sebelum dikirim ke penerbit.
                                    </p>
                                    {chapters[currentChapterIdx] && currentChapterIdx < parseInt(bookData.estimasiBab) - 1 && (
                                        <button 
                                            onClick={() => {
                                                setCurrentChapterIdx(currentChapterIdx + 1);
                                                if (!chapters[currentChapterIdx + 1]) generateChapter(currentChapterIdx + 2);
                                            }}
                                            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-bold flex items-center gap-2"
                                        >
                                            Lanjut Bab {currentChapterIdx + 2} <ChevronRight size={18} />
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
                
                {/* FOOTER DISCLAIMER */}
                <div className="mt-8 text-center text-xs text-gray-400">
                    <p>Tidak ada sistem AI yang dapat menjamin hasil "anti gagal" atau "pasti diterima penerbit mayor".</p>
                    <p>PenaAI 76 dirancang untuk memaksimalkan orisinalitas, akurasi, dan kualitas struktural naskah Anda.</p>
                </div>
            </main>

            <style dangerouslySetInnerHTML={{__html: `
                .custom-scrollbar::-webkit-scrollbar {
                    width: 8px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: #f1f1f1; 
                    border-radius: 4px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: #c1c1c1; 
                    border-radius: 4px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                    background: #a8a8a8; 
                }
            `}} />
        </div>
    );
}