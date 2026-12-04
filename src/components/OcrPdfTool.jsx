import React, { useState, useEffect, useMemo } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { createWorker } from 'tesseract.js';
import {
    ScanText,
    Download,
    Loader2,
    FileText,
    CheckCircle2,
    X,
    Settings,
    AlertCircle,
    Copy,
    Check,
    Search,
    Languages
} from 'lucide-react';

import AuthDownloadWrapper from './AuthDownloadWrapper';
import MarketingSection from './MarketingSection';

pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;

const OCR_LANGUAGES = [
    { code: 'eng', name: 'English' },
    { code: 'spa', name: 'Spanish' },
    { code: 'fra', name: 'French' },
    { code: 'deu', name: 'German' },
    { code: 'ita', name: 'Italian' },
    { code: 'por', name: 'Portuguese' },
    { code: 'nld', name: 'Dutch' },
    { code: 'pol', name: 'Polish' },
    { code: 'rus', name: 'Russian' },
    { code: 'tur', name: 'Turkish' },
    { code: 'ara', name: 'Arabic' },
    { code: 'chi_sim', name: 'Chinese (Simplified)' },
    { code: 'chi_tra', name: 'Chinese (Traditional)' },
    { code: 'jpn', name: 'Japanese' },
    { code: 'kor', name: 'Korean' },
    { code: 'hin', name: 'Hindi' },
    { code: 'tha', name: 'Thai' },
    { code: 'vie', name: 'Vietnamese' },
    { code: 'ind', name: 'Indonesian' },
    { code: 'msa', name: 'Malay' },
    { code: 'swe', name: 'Swedish' },
    { code: 'nor', name: 'Norwegian' },
    { code: 'dan', name: 'Danish' },
    { code: 'fin', name: 'Finnish' },
];

const MAX_SELECTED_LANGS = 4;

/**
 * Filter a string to characters encodable by pdf-lib's StandardFonts (WinAnsi).
 * Prevents PDF generation from failing when OCR recognizes non-Latin scripts.
 */
function toWinAnsiSafe(text, font) {
    if (!text) return '';
    try {
        font.encodeText(text);
        return text;
    } catch {
        let safe = '';
        for (const ch of text) {
            try {
                font.encodeText(ch);
                safe += ch;
            } catch {
                // Skip glyph not supported by WinAnsi standard font
            }
        }
        return safe;
    }
}

/**
 * Extract word objects with bounding boxes from Tesseract.js recognize() data.
 */
function extractWordsFromTesseractData(data) {
    const words = [];
    if (Array.isArray(data?.blocks)) {
        for (const block of data.blocks) {
            for (const para of block.paragraphs || []) {
                for (const line of para.lines || []) {
                    for (const word of line.words || []) {
                        if (word?.text?.trim() && word.bbox) {
                            words.push(word);
                        }
                    }
                }
            }
        }
    }
    return words;
}

const OcrPdfTool = () => {
    const [file, setFile] = useState(null);
    const [isDragging, setIsDragging] = useState(false);
    const [selectedLangs, setSelectedLangs] = useState(['eng']);
    const [langSearch, setLangSearch] = useState('');
    const [ocrMode, setOcrMode] = useState('all'); // 'all' | 'scanned_only'
    const [renderScale, setRenderScale] = useState(1.5); // 1.5 | 2.0

    const [isProcessing, setIsProcessing] = useState(false);
    const [overallProgress, setOverallProgress] = useState(0);
    const [statusText, setStatusText] = useState('');
    const [error, setError] = useState('');

    const [resultUrl, setResultUrl] = useState(null);
    const [extractedText, setExtractedText] = useState('');
    const [stats, setStats] = useState(null);
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        return () => {
            if (resultUrl) {
                URL.revokeObjectURL(resultUrl);
            }
        };
    }, [resultUrl]);

    const filteredLanguages = useMemo(() => {
        const q = langSearch.trim().toLowerCase();
        if (!q) return OCR_LANGUAGES;
        return OCR_LANGUAGES.filter(
            (l) => l.name.toLowerCase().includes(q) || l.code.toLowerCase().includes(q)
        );
    }, [langSearch]);

    const resetResult = () => {
        if (resultUrl) URL.revokeObjectURL(resultUrl);
        setResultUrl(null);
        setExtractedText('');
        setStats(null);
        setError('');
        setOverallProgress(0);
        setStatusText('');
        setCopied(false);
    };

    const handleSelectedFile = (selectedFile) => {
        if (!selectedFile) return;
        if (selectedFile.type !== 'application/pdf' && !selectedFile.name.toLowerCase().endsWith('.pdf')) {
            setError('Please select a valid PDF file.');
            return;
        }
        setFile(selectedFile);
        resetResult();
    };

    const onFileChange = (e) => {
        if (e.target.files && e.target.files.length > 0) {
            handleSelectedFile(e.target.files[0]);
        }
    };

    const onDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            handleSelectedFile(e.dataTransfer.files[0]);
        }
    };

    const toggleLanguage = (code) => {
        if (isProcessing) return;
        setError('');
        setSelectedLangs((prev) => {
            if (prev.includes(code)) {
                if (prev.length === 1) return prev; // Keep at least 1 language
                return prev.filter((c) => c !== code);
            }
            if (prev.length >= MAX_SELECTED_LANGS) {
                setError(`You can select up to ${MAX_SELECTED_LANGS} languages at once.`);
                return prev;
            }
            return [...prev, code];
        });
    };

    const runOcr = async () => {
        if (!file) {
            setError('Please select a PDF file first.');
            return;
        }

        let worker = null;
        try {
            setIsProcessing(true);
            resetResult();
            setStatusText('Loading PDF document...');

            const rawBuffer = await file.arrayBuffer();
            const pdfJsDoc = await pdfjsLib.getDocument({ data: rawBuffer.slice(0) }).promise;
            const pdfLibDoc = await PDFDocument.load(rawBuffer.slice(0), { ignoreEncryption: true });
            const helveticaFont = await pdfLibDoc.embedFont(StandardFonts.Helvetica);

            const numPages = pdfJsDoc.numPages;
            const langString = selectedLangs.join('+');

            setStatusText(`Initializing OCR engine (${selectedLangs.join(', ')})...`);
            let currentPageIndex = 0;

            worker = await createWorker(langString, 1, {
                logger: (m) => {
                    if (m && m.status === 'recognizing text' && numPages > 0) {
                        const pagePct = m.progress || 0;
                        const totalPct = Math.min(
                            99,
                            Math.round(((currentPageIndex + pagePct) / numPages) * 100)
                        );
                        setOverallProgress(totalPct);
                        setStatusText(
                            `Recognizing page ${currentPageIndex + 1} of ${numPages} (${Math.round(pagePct * 100)}%)...`
                        );
                    } else if (m && m.status === 'loading tesseract core') {
                        setStatusText('Loading WebAssembly OCR core...');
                    } else if (m && m.status === 'loading language traineddata') {
                        setStatusText(`Downloading language data (${langString})...`);
                    }
                },
            });

            let pagesOcrd = 0;
            let pagesSkipped = 0;
            let totalWords = 0;
            const pageTexts = [];

            for (let i = 1; i <= numPages; i++) {
                currentPageIndex = i - 1;
                const page = await pdfJsDoc.getPage(i);
                const pdfLibPage = pdfLibDoc.getPage(i - 1);

                // Check existing text if user selected 'scanned_only'
                const textContent = await page.getTextContent();
                const existingText = textContent.items
                    .map((item) => item.str || '')
                    .join(' ')
                    .replace(/\s+/g, ' ')
                    .trim();

                if (ocrMode === 'scanned_only' && existingText.length > 15) {
                    pagesSkipped += 1;
                    pageTexts.push(`--- Page ${i} (Existing Text) ---\n${existingText}`);
                    setOverallProgress(Math.round((i / numPages) * 100));
                    continue;
                }

                setStatusText(`Rendering page ${i} of ${numPages}...`);
                const viewport = page.getViewport({ scale: renderScale });
                const canvas = document.createElement('canvas');
                canvas.width = Math.floor(viewport.width);
                canvas.height = Math.floor(viewport.height);
                const ctx = canvas.getContext('2d');

                await page.render({ canvasContext: ctx, viewport }).promise;

                setStatusText(`Running OCR on page ${i} of ${numPages}...`);
                const { data } = await worker.recognize(canvas, {}, { text: true, blocks: true });

                const words = extractWordsFromTesseractData(data);
                for (const word of words) {
                    const safeText = toWinAnsiSafe(word.text.trim(), helveticaFont);
                    if (!safeText) continue;

                    const [pdfX0, pdfY0] = viewport.convertToPdfPoint(word.bbox.x0, word.bbox.y1);
                    const [pdfX1, pdfY1] = viewport.convertToPdfPoint(word.bbox.x1, word.bbox.y0);

                    const x = Math.min(pdfX0, pdfX1);
                    const y = Math.min(pdfY0, pdfY1);
                    const boxHeight = Math.max(4, Math.abs(pdfY1 - pdfY0));
                    const boxWidth = Math.max(2, Math.abs(pdfX1 - pdfX0));

                    let fontSize = Math.max(4, Math.min(boxHeight * 0.85, 72));
                    const measuredWidth = helveticaFont.widthOfTextAtSize(safeText, fontSize);
                    if (measuredWidth > boxWidth && measuredWidth > 0) {
                        fontSize = Math.max(3, fontSize * (boxWidth / measuredWidth));
                    }

                    pdfLibPage.drawText(safeText, {
                        x,
                        y,
                        size: fontSize,
                        font: helveticaFont,
                        color: rgb(0, 0, 0),
                        opacity: 0,
                    });
                }

                pagesOcrd += 1;
                totalWords += words.length;
                const cleanPageText = (data?.text || '').trim();
                pageTexts.push(`--- Page ${i} ---\n${cleanPageText || '(No text detected)'}`);
                setOverallProgress(Math.round((i / numPages) * 100));
            }

            setStatusText('Embedding searchable text layer...');
            const pdfBytes = await pdfLibDoc.save();
            const blob = new Blob([pdfBytes], { type: 'application/pdf' });
            const url = URL.createObjectURL(blob);

            setResultUrl(url);
            setExtractedText(pageTexts.join('\n\n'));
            setStats({
                numPages,
                pagesOcrd,
                pagesSkipped,
                totalWords,
                languages: selectedLangs
                    .map((c) => OCR_LANGUAGES.find((l) => l.code === c)?.name || c)
                    .join(', '),
            });
            setOverallProgress(100);
            setStatusText('OCR completed!');
        } catch (err) {
            console.error('OCR PDF Error:', err);
            setError(err?.message || 'Failed to run OCR on this PDF. Please try again.');
        } finally {
            if (worker) {
                try {
                    await worker.terminate();
                } catch {
                    // Ignore worker termination errors
                }
            }
            setIsProcessing(false);
        }
    };

    const handleDownloadPdf = () => {
        if (!resultUrl || !file) return;
        const link = document.createElement('a');
        link.href = resultUrl;
        link.download = `ocr_${file.name}`;
        link.click();
    };

    const handleDownloadTxt = () => {
        if (!extractedText || !file) return;
        const blob = new Blob([extractedText], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${file.name.replace(/\.pdf$/i, '')}_ocr.txt`;
        link.click();
        URL.revokeObjectURL(url);
    };

    const handleCopyText = async () => {
        if (!extractedText) return;
        try {
            await navigator.clipboard.writeText(extractedText);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            setError('Could not copy text to clipboard.');
        }
    };

    return (
        <div className="tool-content animate-fadeIn">
            <main className="main-layout">
                <section>
                    {!file ? (
                        <div
                            className={`glass-card clickable ${isDragging ? 'drag-over' : ''}`}
                            onClick={() => document.getElementById('ocr-pdf-upload').click()}
                            onDragOver={(e) => {
                                e.preventDefault();
                                setIsDragging(true);
                            }}
                            onDragLeave={() => setIsDragging(false)}
                            onDrop={onDrop}
                            style={isDragging ? { borderColor: 'var(--primary)', background: 'rgba(79, 70, 229, 0.04)' } : undefined}
                        >
                            <div className="upload-zone">
                                <div className="huge-select-btn">Select PDF file</div>
                                <p className="upload-subtext">or drop scanned PDF here</p>
                                <input
                                    type="file"
                                    id="ocr-pdf-upload"
                                    hidden
                                    accept=".pdf,application/pdf"
                                    onChange={onFileChange}
                                />
                            </div>
                        </div>
                    ) : (
                        <div className="glass-card">
                            <div className="file-info-header">
                                <FileText />
                                <div className="file-details">
                                    <p className="file-name">{file.name}</p>
                                    <p className="file-meta">
                                        Source Document • {(file.size / 1024 / 1024).toFixed(2)} MB
                                    </p>
                                </div>
                                <button
                                    className="icon-btn"
                                    onClick={() => {
                                        if (!isProcessing) {
                                            setFile(null);
                                            resetResult();
                                        }
                                    }}
                                    disabled={isProcessing}
                                    title="Remove file"
                                >
                                    <X size={20} />
                                </button>
                            </div>

                            {!stats ? (
                                <div className="preview-placeholder">
                                    <ScanText size={64} style={{ opacity: 0.25 }} />
                                    <p>
                                        {isProcessing
                                            ? statusText
                                            : 'Select document language(s) and click Start OCR'}
                                    </p>
                                    {isProcessing && (
                                        <div style={{ width: '100%', maxWidth: '380px', marginTop: '0.75rem' }}>
                                            <div
                                                style={{
                                                    height: '8px',
                                                    width: '100%',
                                                    background: 'var(--border-color)',
                                                    borderRadius: '999px',
                                                    overflow: 'hidden',
                                                }}
                                            >
                                                <div
                                                    style={{
                                                        height: '100%',
                                                        width: `${overallProgress}%`,
                                                        background: 'var(--primary)',
                                                        transition: 'width 0.25s ease',
                                                    }}
                                                />
                                            </div>
                                            <p
                                                style={{
                                                    textAlign: 'center',
                                                    fontSize: '0.82rem',
                                                    color: 'var(--text-muted)',
                                                    marginTop: '0.4rem',
                                                }}
                                            >
                                                {overallProgress}% complete
                                            </p>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div style={{ margin: '1rem 0' }}>
                                    <div
                                        style={{
                                            background: '#f0fdf4',
                                            border: '1px solid #bbf7d0',
                                            color: '#166534',
                                            padding: '1rem',
                                            borderRadius: '10px',
                                            marginBottom: '1rem',
                                        }}
                                    >
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                                            <CheckCircle2 size={18} />
                                            <span>Searchable PDF Ready!</span>
                                        </div>
                                        <p style={{ fontSize: '0.88rem', margin: 0 }}>
                                            Processed {stats.pagesOcrd} of {stats.numPages} page(s)
                                            {stats.pagesSkipped > 0 ? ` (${stats.pagesSkipped} already searchable, skipped)` : ''}
                                            {' '}• {stats.totalWords.toLocaleString()} words indexed • Languages: {stats.languages}
                                        </p>
                                    </div>

                                    {extractedText && (
                                        <div style={{ marginBottom: '1rem' }}>
                                            <div
                                                style={{
                                                    display: 'flex',
                                                    justifyContent: 'space-between',
                                                    alignItems: 'center',
                                                    marginBottom: '0.5rem',
                                                    gap: '0.5rem',
                                                    flexWrap: 'wrap',
                                                }}
                                            >
                                                <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                                                    Extracted Text Preview
                                                </span>
                                                <div style={{ display: 'flex', gap: '0.5rem' }}>
                                                    <button
                                                        type="button"
                                                        onClick={handleCopyText}
                                                        className="toggle-btn"
                                                        style={{
                                                            display: 'inline-flex',
                                                            alignItems: 'center',
                                                            gap: '0.35rem',
                                                            padding: '0.35rem 0.7rem',
                                                            fontSize: '0.8rem',
                                                            border: '1px solid var(--border-color)',
                                                            borderRadius: '6px',
                                                            background: 'var(--bg-white)',
                                                            color: 'var(--text-main)',
                                                        }}
                                                    >
                                                        {copied ? <Check size={14} /> : <Copy size={14} />}
                                                        {copied ? 'Copied' : 'Copy Text'}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={handleDownloadTxt}
                                                        className="toggle-btn"
                                                        style={{
                                                            display: 'inline-flex',
                                                            alignItems: 'center',
                                                            gap: '0.35rem',
                                                            padding: '0.35rem 0.7rem',
                                                            fontSize: '0.8rem',
                                                            border: '1px solid var(--border-color)',
                                                            borderRadius: '6px',
                                                            background: 'var(--bg-white)',
                                                            color: 'var(--text-main)',
                                                        }}
                                                    >
                                                        <FileText size={14} />
                                                        Download .txt
                                                    </button>
                                                </div>
                                            </div>
                                            <textarea
                                                readOnly
                                                value={extractedText}
                                                rows={7}
                                                style={{
                                                    width: '100%',
                                                    padding: '0.75rem',
                                                    borderRadius: '8px',
                                                    border: '1px solid var(--border-color)',
                                                    background: 'var(--bg-color)',
                                                    color: 'var(--text-main)',
                                                    fontSize: '0.84rem',
                                                    lineHeight: 1.5,
                                                    resize: 'vertical',
                                                    fontFamily: 'inherit',
                                                }}
                                            />
                                        </div>
                                    )}
                                </div>
                            )}

                            {error && (
                                <div className="status-msg error" style={{ marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#dc2626', fontSize: '0.88rem' }}>
                                    <AlertCircle size={16} />
                                    <span>{error}</span>
                                </div>
                            )}

                            {resultUrl ? (
                                <AuthDownloadWrapper>
                                    <button className="action-btn" onClick={handleDownloadPdf}>
                                        <Download size={20} /> Download Searchable PDF
                                    </button>
                                </AuthDownloadWrapper>
                            ) : (
                                <AuthDownloadWrapper>
                                    <button
                                        className="action-btn"
                                        onClick={runOcr}
                                        disabled={isProcessing}
                                    >
                                        {isProcessing ? (
                                            <>
                                                <Loader2 className="animate-spin" size={20} /> Running OCR...
                                            </>
                                        ) : (
                                            <>
                                                <ScanText size={20} /> Make PDF Searchable (OCR)
                                            </>
                                        )}
                                    </button>
                                </AuthDownloadWrapper>
                            )}
                        </div>
                    )}
                </section>

                <aside className="glass-card">
                    <div className="aside-header">
                        <Settings size={20} />
                        <h3>OCR Settings</h3>
                    </div>

                    <div className="controls-group">
                        <div className="control-item">
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                                <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', margin: 0 }}>
                                    <Languages size={15} /> Document Languages
                                </label>
                                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                    {selectedLangs.length}/{MAX_SELECTED_LANGS} selected
                                </span>
                            </div>

                            {/* Selected Language Chips */}
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginBottom: '0.6rem' }}>
                                {selectedLangs.map((code) => {
                                    const lang = OCR_LANGUAGES.find((l) => l.code === code);
                                    return (
                                        <span
                                            key={code}
                                            style={{
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: '0.3rem',
                                                padding: '0.25rem 0.55rem',
                                                borderRadius: '999px',
                                                background: 'var(--primary)',
                                                color: '#fff',
                                                fontSize: '0.78rem',
                                                fontWeight: 600,
                                            }}
                                        >
                                            {lang?.name || code}
                                            {selectedLangs.length > 1 && (
                                                <button
                                                    type="button"
                                                    onClick={() => toggleLanguage(code)}
                                                    disabled={isProcessing}
                                                    style={{
                                                        background: 'transparent',
                                                        border: 'none',
                                                        color: '#fff',
                                                        cursor: 'pointer',
                                                        padding: 0,
                                                        display: 'inline-flex',
                                                        alignItems: 'center',
                                                    }}
                                                    aria-label={`Remove ${lang?.name || code}`}
                                                >
                                                    <X size={12} />
                                                </button>
                                            )}
                                        </span>
                                    );
                                })}
                            </div>

                            {/* Language Search */}
                            <div style={{ position: 'relative', marginBottom: '0.5rem' }}>
                                <Search
                                    size={14}
                                    style={{
                                        position: 'absolute',
                                        left: '0.65rem',
                                        top: '50%',
                                        transform: 'translateY(-50%)',
                                        color: 'var(--text-muted)',
                                    }}
                                />
                                <input
                                    type="text"
                                    placeholder="Search 24 languages..."
                                    value={langSearch}
                                    onChange={(e) => setLangSearch(e.target.value)}
                                    disabled={isProcessing}
                                    style={{
                                        width: '100%',
                                        padding: '0.45rem 0.65rem 0.45rem 2rem',
                                        borderRadius: '8px',
                                        border: '1px solid var(--border-color)',
                                        background: 'var(--bg-white)',
                                        color: 'var(--text-main)',
                                        fontSize: '0.83rem',
                                    }}
                                />
                            </div>

                            {/* Scrollable Language List */}
                            <div
                                style={{
                                    maxHeight: '185px',
                                    overflowY: 'auto',
                                    border: '1px solid var(--border-color)',
                                    borderRadius: '8px',
                                    background: 'var(--bg-white)',
                                    padding: '0.25rem',
                                }}
                            >
                                {filteredLanguages.map((lang) => {
                                    const active = selectedLangs.includes(lang.code);
                                    return (
                                        <button
                                            key={lang.code}
                                            type="button"
                                            onClick={() => toggleLanguage(lang.code)}
                                            disabled={isProcessing}
                                            style={{
                                                width: '100%',
                                                display: 'flex',
                                                justifyContent: 'space-between',
                                                alignItems: 'center',
                                                padding: '0.4rem 0.6rem',
                                                border: 'none',
                                                borderRadius: '6px',
                                                background: active ? 'rgba(79, 70, 229, 0.1)' : 'transparent',
                                                color: active ? 'var(--primary)' : 'var(--text-main)',
                                                fontWeight: active ? 600 : 400,
                                                fontSize: '0.84rem',
                                                cursor: isProcessing ? 'not-allowed' : 'pointer',
                                                textAlign: 'left',
                                            }}
                                        >
                                            <span>{lang.name}</span>
                                            {active && <Check size={14} />}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="control-item">
                            <label>Page Mode</label>
                            <div className="toggle-group" style={{ flexDirection: 'column', background: 'transparent', gap: '0.45rem' }}>
                                <button
                                    type="button"
                                    disabled={isProcessing}
                                    onClick={() => setOcrMode('all')}
                                    className={`toggle-btn ${ocrMode === 'all' ? 'active' : ''}`}
                                    style={{
                                        border: '1px solid var(--border-color)',
                                        background: ocrMode === 'all' ? 'var(--primary)' : 'var(--bg-white)',
                                        color: ocrMode === 'all' ? '#fff' : 'var(--text-main)',
                                        padding: '0.65rem',
                                        textAlign: 'left',
                                    }}
                                >
                                    OCR All Pages
                                </button>
                                <button
                                    type="button"
                                    disabled={isProcessing}
                                    onClick={() => setOcrMode('scanned_only')}
                                    className={`toggle-btn ${ocrMode === 'scanned_only' ? 'active' : ''}`}
                                    style={{
                                        border: '1px solid var(--border-color)',
                                        background: ocrMode === 'scanned_only' ? 'var(--primary)' : 'var(--bg-white)',
                                        color: ocrMode === 'scanned_only' ? '#fff' : 'var(--text-main)',
                                        padding: '0.65rem',
                                        textAlign: 'left',
                                    }}
                                >
                                    Scanned Pages Only (Skip Digital Text)
                                </button>
                            </div>
                        </div>

                        <div className="control-item">
                            <label>Recognition Quality</label>
                            <div className="toggle-group" style={{ flexDirection: 'column', background: 'transparent', gap: '0.45rem' }}>
                                <button
                                    type="button"
                                    disabled={isProcessing}
                                    onClick={() => setRenderScale(1.5)}
                                    className={`toggle-btn ${renderScale === 1.5 ? 'active' : ''}`}
                                    style={{
                                        border: '1px solid var(--border-color)',
                                        background: renderScale === 1.5 ? 'var(--primary)' : 'var(--bg-white)',
                                        color: renderScale === 1.5 ? '#fff' : 'var(--text-main)',
                                        padding: '0.65rem',
                                        textAlign: 'left',
                                    }}
                                >
                                    Standard (Faster)
                                </button>
                                <button
                                    type="button"
                                    disabled={isProcessing}
                                    onClick={() => setRenderScale(2.0)}
                                    className={`toggle-btn ${renderScale === 2.0 ? 'active' : ''}`}
                                    style={{
                                        border: '1px solid var(--border-color)',
                                        background: renderScale === 2.0 ? 'var(--primary)' : 'var(--bg-white)',
                                        color: renderScale === 2.0 ? '#fff' : 'var(--text-main)',
                                        padding: '0.65rem',
                                        textAlign: 'left',
                                    }}
                                >
                                    High Accuracy (Best for Small Text)
                                </button>
                            </div>
                        </div>
                    </div>
                </aside>
            </main>

            <MarketingSection toolId="ocr" />
        </div>
    );
};

export default OcrPdfTool;
