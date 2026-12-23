import React, { useState, useEffect, useRef } from 'react';
import {
    Eraser,
    Search,
    Trash2,
    Download,
    Loader2,
    FileText,
    CheckCircle2,
    X,
    AlertCircle,
    Info,
    Zap,
    Eye,
    EyeOff,
    MousePointer,
    ZoomIn,
    ZoomOut,
    RotateCcw,
    Sparkles,
    Sliders,
    ChevronLeft,
    ChevronRight,
    Check,
    Layers,
    ShieldCheck,
    Square
} from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';

// Setup pdf.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;

import AuthDownloadWrapper from './AuthDownloadWrapper';
import MarketingSection from './MarketingSection';
import {
    scanPdfWatermarks,
    applyWatermarkRemovalToDoc,
    applyInpaintBoxesToDoc
} from '../utils/pdfWatermarkEngine';

// --- MAIN COMPONENT ---

const WatermarkRemoverTool = () => {
    const [file, setFile] = useState(null);
    const [pdfDocProxy, setPdfDocProxy] = useState(null);
    const [numPages, setNumPages] = useState(0);
    const [currentPage, setCurrentPage] = useState(1);
    const [zoomScale, setZoomScale] = useState(1.1);

    // States for progress and completion
    const [isScanning, setIsScanning] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [processProgress, setProcessProgress] = useState(0);
    const [processStepText, setProcessStepText] = useState('');
    const [complete, setComplete] = useState(false);
    const [downloadUrl, setDownloadUrl] = useState(null);
    const [cleanedPdfBytes, setCleanedPdfBytes] = useState(null);
    const [cleanedPageProxy, setCleanedPageProxy] = useState(null);

    // Interactive Preview Controls
    const [toolMode, setToolMode] = useState('box'); // 'box' (drag to erase) or 'pan'
    const [showCleanedPreview, setShowCleanedPreview] = useState(false);
    const [customBoxes, setCustomBoxes] = useState([]); // [{id, page, x, y, w, h, applyToAll}] (normalized 0..1)
    const [tempBox, setTempBox] = useState(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const [startPos, setStartPos] = useState({ x: 0, y: 0 });

    // Detection Data
    const [detectedObjects, setDetectedObjects] = useState([]); // {id, name, count, type}
    const [detectedText, setDetectedText] = useState([]); // {text, count, confidence, isPositional, isAngled}
    const [detectedTransparentGS, setDetectedTransparentGS] = useState([]); // names of ExtGStates with ca < 0.88
    const [hasAnnotations, setHasAnnotations] = useState(false);

    // Removal Engine Selections & Settings
    const [selectedObjects, setSelectedObjects] = useState(new Set());
    const [selectedText, setSelectedText] = useState(new Set());
    const [targetText, setTargetText] = useState('');

    // Stubborn Watermark Filter Toggles (Dpdf parity)
    const [removeAngledText, setRemoveAngledText] = useState(true);
    const [removeTransparentLayers, setRemoveTransparentLayers] = useState(true);
    const [removeLightGrayWatermarks, setRemoveLightGrayWatermarks] = useState(true);
    const [removeMarkedContent, setRemoveMarkedContent] = useState(true);
    const [removeAnnots, setRemoveAnnots] = useState(true);
    const [isUltraMode, setIsUltraMode] = useState(false); // OpenCV Inpainting for Scanned PDFs
    const [isCvLoaded, setIsCvLoaded] = useState(false);

    // Refs
    const canvasRef = useRef(null);
    const canvasContainerRef = useRef(null);

    useEffect(() => {
        if (!document.querySelector('script[data-opencv="true"]')) {
            const script = document.createElement('script');
            script.src = 'https://docs.opencv.org/4.10.0/opencv.js';
            script.async = true;
            script.dataset.opencv = 'true';
            document.head.appendChild(script);
        }
        const checkCv = setInterval(() => {
            if (window.cv && window.cv.getBuildInformation) {
                setIsCvLoaded(true);
                clearInterval(checkCv);
            }
        }, 1000);
        return () => clearInterval(checkCv);
    }, []);

    const onFileChange = async (e) => {
        const selectedFile = e.target.files[0];
        if (selectedFile && selectedFile.type === 'application/pdf') {
            setFile(selectedFile);
            setComplete(false);
            setDownloadUrl(null);
            setCleanedPdfBytes(null);
            setCleanedPageProxy(null);
            setShowCleanedPreview(false);
            setCustomBoxes([]);
            setDetectedObjects([]);
            setDetectedText([]);
            setDetectedTransparentGS([]);
            setHasAnnotations(false);
            setSelectedObjects(new Set());
            setSelectedText(new Set());
            setCurrentPage(1);

            try {
                const arrayBuffer = await selectedFile.arrayBuffer();
                const proxy = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
                setPdfDocProxy(proxy);
                setNumPages(proxy.numPages);
                scanPDF(selectedFile, proxy);
            } catch (err) {
                console.error("Error opening PDF preview", err);
                alert("Failed to load PDF preview. File might be password protected.");
            }
        }
    };

    // Deep Analysis of PDF (Streams, ExtGStates, XObjects, Text)
    const scanPDF = async (pdfFile, proxy) => {
        setIsScanning(true);
        try {
            const scanRes = await scanPdfWatermarks(pdfFile, proxy);
            setDetectedTransparentGS(scanRes.detectedTransparentGS);
            setDetectedText(scanRes.detectedText);
            setDetectedObjects(scanRes.detectedObjects);
            setHasAnnotations(scanRes.hasAnnotations);
            setSelectedObjects(scanRes.autoSelectedObj);
            setSelectedText(scanRes.autoSelectedTxt);
        } catch (err) {
            console.error("Deep Scan error", err);
        } finally {
            setIsScanning(false);
        }
    };

    // Render Preview on Canvas
    useEffect(() => {
        let isCancelled = false;
        const renderPage = async () => {
            const proxy = showCleanedPreview && cleanedPageProxy ? cleanedPageProxy : pdfDocProxy;
            if (!proxy || !canvasRef.current) return;

            try {
                const page = await proxy.getPage(showCleanedPreview && cleanedPageProxy ? 1 : currentPage);
                const viewport = page.getViewport({ scale: zoomScale });
                const canvas = canvasRef.current;
                const context = canvas.getContext('2d');
                canvas.width = viewport.width;
                canvas.height = viewport.height;

                const renderContext = {
                    canvasContext: context,
                    viewport: viewport
                };

                await page.render(renderContext).promise;
            } catch (err) {
                if (!isCancelled) console.error("Canvas render error", err);
            }
        };

        renderPage();
        return () => { isCancelled = true; };
    }, [pdfDocProxy, cleanedPageProxy, currentPage, zoomScale, showCleanedPreview]);

    // Fast Single-Page Clean for Instant "Before & After" Preview
    const generateCleanedPreview = async () => {
        if (!file || !pdfDocProxy) return;
        try {
            const arrayBuffer = await file.arrayBuffer();
            const pdfDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });

            // Extract single current page for fast preview
            const singlePageDoc = await PDFDocument.create();
            const [copiedPage] = await singlePageDoc.copyPages(pdfDoc, [currentPage - 1]);
            singlePageDoc.addPage(copiedPage);

            // Execute clean on this single page doc
            await executeWatermarkRemovalOnDoc(singlePageDoc, true);

            const previewBytes = await singlePageDoc.save();
            const previewProxy = await pdfjsLib.getDocument({ data: previewBytes }).promise;
            setCleanedPageProxy(previewProxy);
            setShowCleanedPreview(true);
        } catch (err) {
            console.error("Error generating cleaned preview:", err);
            alert("Could not generate instant preview. You can still proceed to Remove & Download.");
        }
    };

    // Core Multi-Engine Watermark Cleaner (Shared between Preview and Full Download)
    const executeWatermarkRemovalOnDoc = async (pdfDoc) => {
        await applyWatermarkRemovalToDoc(pdfDoc, {
            detectedTransparentGS,
            detectedObjects,
            selectedObjects,
            selectedText,
            targetText,
            customBoxes,
            removeAngledText,
            removeTransparentLayers,
            removeLightGrayWatermarks,
            removeMarkedContent,
            removeAnnots
        });
    };

    // Full Execution (Remove & Download)
    const removeWatermarks = async () => {
        if (!file) return;
        setIsProcessing(true);
        setProcessProgress(15);
        setProcessStepText('Scanning PDF structure and graphics layers...');

        try {
            const arrayBuffer = await file.arrayBuffer();
            const pdfDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });

            setProcessProgress(40);
            setProcessStepText('Excising watermark objects, transparent states & text...');

            await executeWatermarkRemovalOnDoc(pdfDoc, false);

            setProcessProgress(75);
            setProcessStepText('Reconstructing clean vector document...');

            let finalPdfBytes;

            // Optional Ultra Mode (OpenCV / AI Inpainting on Scanned Pages)
            if (isUltraMode && (isCvLoaded || customBoxes.length > 0)) {
                setProcessStepText('Applying Deep AI inpainting to pixels...');
                const inpaintPdfDoc = await applyInpaintBoxesToDoc(pdfDoc, customBoxes);
                finalPdfBytes = await inpaintPdfDoc.save();
            } else {
                finalPdfBytes = await pdfDoc.save();
            }

            setProcessProgress(95);
            setProcessStepText('Finalizing clean PDF download...');

            setCleanedPdfBytes(finalPdfBytes);
            const blob = new Blob([finalPdfBytes], { type: 'application/pdf' });
            const url = URL.createObjectURL(blob);
            setDownloadUrl(url);

            // Auto-trigger download
            const link = document.createElement('a');
            link.href = url;
            link.download = `cleaned_${file.name}`;
            link.click();

            setProcessProgress(100);
            setComplete(true);
        } catch (error) {
            console.error("Error during watermark removal:", error);
            alert(`Watermark removal failed: ${error.message}`);
        } finally {
            setIsProcessing(false);
        }
    };

    // Canvas Pointer Events for Drawing Selection Box
    const handlePointerDown = (e) => {
        if (toolMode !== 'box' || !canvasContainerRef.current) return;
        const rect = canvasContainerRef.current.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        setIsDrawing(true);
        setStartPos({ x, y });
        setTempBox({ left: x, top: y, width: 0, height: 0 });
    };

    const handlePointerMove = (e) => {
        if (!isDrawing || !canvasContainerRef.current) return;
        const rect = canvasContainerRef.current.getBoundingClientRect();
        const currentX = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
        const currentY = Math.max(0, Math.min(e.clientY - rect.top, rect.height));

        const left = Math.min(startPos.x, currentX);
        const top = Math.min(startPos.y, currentY);
        const width = Math.abs(currentX - startPos.x);
        const height = Math.abs(currentY - startPos.y);

        setTempBox({ left, top, width, height });
    };

    const handlePointerUp = () => {
        if (!isDrawing || !canvasContainerRef.current || !tempBox) return;
        setIsDrawing(false);

        if (tempBox.width > 12 && tempBox.height > 12) {
            const rect = canvasContainerRef.current.getBoundingClientRect();
            const newBox = {
                id: Date.now(),
                page: currentPage,
                x: tempBox.left / rect.width,
                y: tempBox.top / rect.height,
                w: tempBox.width / rect.width,
                h: tempBox.height / rect.height,
                applyToAll: true
            };
            setCustomBoxes(prev => [...prev, newBox]);
        }
        setTempBox(null);
    };

    const removeBox = (boxId) => {
        setCustomBoxes(prev => prev.filter(b => b.id !== boxId));
    };

    const toggleTextSelection = (text) => {
        const next = new Set(selectedText);
        if (next.has(text)) next.delete(text);
        else next.add(text);
        setSelectedText(next);
    };

    const toggleObjectSelection = (id) => {
        const next = new Set(selectedObjects);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        setSelectedObjects(next);
    };

    const selectAllDetections = () => {
        const allText = new Set(detectedText.map(t => t.text));
        const allObj = new Set(detectedObjects.map(o => o.id));
        setSelectedText(allText);
        setSelectedObjects(allObj);
        setRemoveAngledText(true);
        setRemoveTransparentLayers(true);
        setRemoveLightGrayWatermarks(true);
        setRemoveMarkedContent(true);
    };

    return (
        <div className="tool-content animate-fadeIn">
            <main className="main-layout" style={{ maxWidth: '1360px', margin: '0 auto', gap: '1.5rem' }}>
                {/* Left/Main Column: Interactive Preview Canvas & Navigation */}
                <section>
                    {!file ? (
                        <div className="glass-card clickable" onClick={() => document.getElementById('remove-upload').click()}>
                            <div className="upload-zone" style={{ padding: '6rem 2rem' }}>
                                <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'rgba(37, 99, 235, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary)', marginBottom: '1rem' }}>
                                    <Eraser size={32} />
                                </div>
                                <div className="huge-select-btn">Select PDF to Remove Watermark</div>
                                <p className="upload-subtext" style={{ fontSize: '0.95rem' }}>or drag & drop PDF here</p>
                                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                                    <span style={{ fontSize: '0.78rem', padding: '0.2rem 0.6rem', background: 'rgba(37, 99, 235, 0.08)', borderRadius: '12px', color: 'var(--primary)', fontWeight: 600 }}>
                                        ⚡ Stubborn Cleaner Enabled
                                    </span>
                                </div>
                                <input type="file" id="remove-upload" hidden accept=".pdf" onChange={onFileChange} />
                            </div>
                        </div>
                    ) : (
                        <div className="glass-card" style={{ padding: '1.25rem' }}>
                            {/* Document Header & Navigation Toolbar */}
                            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border-color)', marginBottom: '1rem' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                    <div style={{ width: '38px', height: '38px', borderRadius: '8px', background: 'rgba(37, 99, 235, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary)' }}>
                                        <FileText size={20} />
                                    </div>
                                    <div>
                                        <h3 style={{ fontSize: '1rem', fontWeight: 600, margin: 0, maxWidth: '280px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                            {file.name}
                                        </h3>
                                        <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: 0 }}>
                                            {numPages} {numPages === 1 ? 'Page' : 'Pages'} • {(file.size / 1024 / 1024).toFixed(2)} MB
                                        </p>
                                    </div>
                                </div>

                                {/* Page Switcher & Zoom */}
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <button
                                        className="icon-btn"
                                        disabled={currentPage <= 1 || showCleanedPreview}
                                        onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                                        title="Previous Page"
                                        style={{ padding: '0.4rem', border: '1px solid var(--border-color)', borderRadius: '6px', background: 'var(--bg-white)', cursor: 'pointer' }}
                                    >
                                        <ChevronLeft size={18} />
                                    </button>
                                    <span style={{ fontSize: '0.85rem', fontWeight: 600, padding: '0 0.4rem' }}>
                                        Page {currentPage} of {numPages}
                                    </span>
                                    <button
                                        className="icon-btn"
                                        disabled={currentPage >= numPages || showCleanedPreview}
                                        onClick={() => setCurrentPage(prev => Math.min(numPages, prev + 1))}
                                        title="Next Page"
                                        style={{ padding: '0.4rem', border: '1px solid var(--border-color)', borderRadius: '6px', background: 'var(--bg-white)', cursor: 'pointer' }}
                                    >
                                        <ChevronRight size={18} />
                                    </button>

                                    <div style={{ width: '1px', height: '24px', background: 'var(--border-color)', margin: '0 0.2rem' }} />

                                    <button
                                        className="icon-btn"
                                        onClick={() => setZoomScale(prev => Math.max(0.6, prev - 0.15))}
                                        title="Zoom Out"
                                        style={{ padding: '0.4rem', border: '1px solid var(--border-color)', borderRadius: '6px', background: 'var(--bg-white)', cursor: 'pointer' }}
                                    >
                                        <ZoomOut size={16} />
                                    </button>
                                    <button
                                        className="icon-btn"
                                        onClick={() => setZoomScale(prev => Math.min(2.0, prev + 0.15))}
                                        title="Zoom In"
                                        style={{ padding: '0.4rem', border: '1px solid var(--border-color)', borderRadius: '6px', background: 'var(--bg-white)', cursor: 'pointer' }}
                                    >
                                        <ZoomIn size={16} />
                                    </button>
                                    <button
                                        className="icon-btn"
                                        onClick={() => setFile(null)}
                                        title="Close PDF"
                                        style={{ padding: '0.4rem', border: '1px solid var(--border-color)', borderRadius: '6px', background: 'var(--bg-white)', cursor: 'pointer', marginLeft: '0.5rem', color: '#ef4444' }}
                                    >
                                        <X size={16} />
                                    </button>
                                </div>
                            </div>

                            {/* Toolbar: Mode Buttons & Before/After Toggle */}
                            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '1rem', background: 'var(--bg-secondary, rgba(0,0,0,0.02))', padding: '0.6rem 0.8rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <button
                                        type="button"
                                        onClick={() => setToolMode('box')}
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '0.4rem',
                                            padding: '0.4rem 0.8rem',
                                            borderRadius: '6px',
                                            fontSize: '0.82rem',
                                            fontWeight: 600,
                                            border: toolMode === 'box' ? '1px solid var(--primary)' : '1px solid var(--border-color)',
                                            background: toolMode === 'box' ? 'rgba(37, 99, 235, 0.1)' : 'var(--bg-white)',
                                            color: toolMode === 'box' ? 'var(--primary)' : 'inherit',
                                            cursor: 'pointer'
                                        }}
                                    >
                                        <Square size={14} /> Drag Box to Erase Area
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setToolMode('pan')}
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '0.4rem',
                                            padding: '0.4rem 0.8rem',
                                            borderRadius: '6px',
                                            fontSize: '0.82rem',
                                            fontWeight: 600,
                                            border: toolMode === 'pan' ? '1px solid var(--primary)' : '1px solid var(--border-color)',
                                            background: toolMode === 'pan' ? 'rgba(37, 99, 235, 0.1)' : 'var(--bg-white)',
                                            color: toolMode === 'pan' ? 'var(--primary)' : 'inherit',
                                            cursor: 'pointer'
                                        }}
                                    >
                                        <MousePointer size={14} /> Normal View
                                    </button>
                                </div>

                                {/* Before / After Preview Toggle */}
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                    <button
                                        type="button"
                                        onClick={() => setShowCleanedPreview(false)}
                                        style={{
                                            padding: '0.35rem 0.7rem',
                                            borderRadius: '6px',
                                            fontSize: '0.8rem',
                                            fontWeight: 600,
                                            border: !showCleanedPreview ? '1px solid var(--primary)' : '1px solid transparent',
                                            background: !showCleanedPreview ? 'rgba(37, 99, 235, 0.1)' : 'transparent',
                                            color: !showCleanedPreview ? 'var(--primary)' : 'var(--text-muted)',
                                            cursor: 'pointer'
                                        }}
                                    >
                                        Original
                                    </button>
                                    <button
                                        type="button"
                                        onClick={generateCleanedPreview}
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '0.3rem',
                                            padding: '0.35rem 0.7rem',
                                            borderRadius: '6px',
                                            fontSize: '0.8rem',
                                            fontWeight: 600,
                                            border: showCleanedPreview ? '1px solid #10b981' : '1px solid var(--border-color)',
                                            background: showCleanedPreview ? 'rgba(16, 185, 129, 0.1)' : 'var(--bg-white)',
                                            color: showCleanedPreview ? '#10b981' : 'inherit',
                                            cursor: 'pointer'
                                        }}
                                        title="Render preview of page with watermarks removed"
                                    >
                                        <Sparkles size={14} /> Cleaned Preview
                                    </button>
                                </div>
                            </div>

                            {/* Canvas Viewport with Box Selection Overlay */}
                            <div style={{ textAlign: 'center', overflow: 'auto', maxHeight: '72vh', padding: '0.5rem', background: 'rgba(0,0,0,0.03)', borderRadius: '8px' }}>
                                <div
                                    ref={canvasContainerRef}
                                    style={{
                                        position: 'relative',
                                        display: 'inline-block',
                                        cursor: toolMode === 'box' ? 'crosshair' : 'default',
                                        userSelect: 'none'
                                    }}
                                    onPointerDown={handlePointerDown}
                                    onPointerMove={handlePointerMove}
                                    onPointerUp={handlePointerUp}
                                >
                                    <canvas
                                        ref={canvasRef}
                                        style={{
                                            display: 'block',
                                            borderRadius: '4px',
                                            boxShadow: '0 8px 30px rgba(0,0,0,0.12)'
                                        }}
                                    />

                                    {/* Existing Custom Removal Boxes */}
                                    {customBoxes
                                        .filter(b => b.applyToAll || b.page === currentPage)
                                        .map(box => (
                                            <div
                                                key={box.id}
                                                style={{
                                                    position: 'absolute',
                                                    left: `${box.x * 100}%`,
                                                    top: `${box.y * 100}%`,
                                                    width: `${box.w * 100}%`,
                                                    height: `${box.h * 100}%`,
                                                    background: 'rgba(239, 68, 68, 0.25)',
                                                    border: '2px dashed #ef4444',
                                                    borderRadius: '4px',
                                                    boxSizing: 'border-box',
                                                    pointerEvents: 'auto'
                                                }}
                                            >
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); removeBox(box.id); }}
                                                    style={{
                                                        position: 'absolute',
                                                        top: '-10px',
                                                        right: '-10px',
                                                        background: '#ef4444',
                                                        color: '#ffffff',
                                                        border: 'none',
                                                        borderRadius: '50%',
                                                        width: '20px',
                                                        height: '20px',
                                                        cursor: 'pointer',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        fontWeight: 'bold',
                                                        boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                                                    }}
                                                    title="Delete this watermark area"
                                                >
                                                    ×
                                                </button>
                                                <div style={{ position: 'absolute', bottom: '2px', left: '4px', background: 'rgba(0,0,0,0.75)', color: 'white', fontSize: '9px', padding: '1px 4px', borderRadius: '2px' }}>
                                                    {box.applyToAll ? 'All Pages' : `Page ${box.page}`}
                                                </div>
                                            </div>
                                        ))}

                                    {/* Temp Drawing Box */}
                                    {tempBox && (
                                        <div
                                            style={{
                                                position: 'absolute',
                                                left: `${tempBox.left}px`,
                                                top: `${tempBox.top}px`,
                                                width: `${tempBox.width}px`,
                                                height: `${tempBox.height}px`,
                                                background: 'rgba(37, 99, 235, 0.25)',
                                                border: '2px dashed var(--primary)',
                                                borderRadius: '4px',
                                                pointerEvents: 'none',
                                                boxSizing: 'border-box'
                                            }}
                                        />
                                    )}
                                </div>
                            </div>

                            {/* Canvas Helper Tip */}
                            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center', marginTop: '0.6rem', marginBottom: 0 }}>
                                💡 Tip: Click and drag anywhere on the page above to erase stubborn or custom watermark areas across all pages.
                            </p>
                        </div>
                    )}
                </section>

                {/* Right Column: Watermark Detection & Control Hub */}
                <aside className="glass-card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
                        <ShieldCheck size={22} style={{ color: 'var(--primary)' }} />
                        <div>
                            <h3 style={{ fontSize: '1.05rem', margin: 0, fontWeight: 700 }}>Watermark Cleaner</h3>
                            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>Smart Multi-Engine Stubborn Watermark Stripper</p>
                        </div>
                    </div>

                    {!file ? (
                        <div style={{ fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: '1.6' }}>
                            <p style={{ marginBottom: '1rem' }}>
                                Works exactly like AI WM Remover to strip even the most stubborn PDF watermarks:
                            </p>
                            <ul style={{ paddingLeft: '1.2rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                <li><b>Rotated & Diagonal Text:</b> Strips VTU, DRAFT, CONFIDENTIAL & diagonal stamps.</li>
                                <li><b>Transparent Graphic Layers:</b> Removes low-opacity vector & text overlays.</li>
                                <li><b>Area Box Eraser:</b> Select any stubborn area to erase it across all pages.</li>
                                <li><b>Preserves Document Content:</b> Text, math equations, underlines, fraction bars, and formatting are 100% preserved.</li>
                            </ul>
                        </div>
                    ) : (
                        <>
                            {/* Scanning Status or Detection Hub */}
                            {isScanning ? (
                                <div style={{ textAlign: 'center', padding: '1.5rem 0' }}>
                                    <Loader2 className="animate-spin" size={36} style={{ color: 'var(--primary)', margin: '0 auto 0.75rem' }} />
                                    <h4 style={{ fontSize: '0.95rem', fontWeight: 600 }}>Deep Scanning Document...</h4>
                                    <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Analyzing layers, graphic states, and text streams</p>
                                </div>
                            ) : (
                                <>
                                    {/* Auto-Detection Summary Card */}
                                    <div style={{ padding: '0.85rem', background: 'rgba(37, 99, 235, 0.05)', borderRadius: '10px', border: '1px solid rgba(37, 99, 235, 0.15)' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                                            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                                <Sparkles size={16} /> {detectedText.length + detectedObjects.length + (detectedTransparentGS.length > 0 ? 1 : 0)} Watermarks Found
                                            </span>
                                            <button
                                                type="button"
                                                onClick={selectAllDetections}
                                                style={{ fontSize: '0.72rem', background: 'transparent', border: 'none', color: 'var(--primary)', fontWeight: 600, cursor: 'pointer', textDecoration: 'underline' }}
                                            >
                                                Select All
                                            </button>
                                        </div>
                                        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>
                                            Auto-targeted diagonal text, low-opacity layers & repeating objects.
                                        </p>
                                    </div>

                                    {/* Detected Elements List */}
                                    <div style={{ maxHeight: '180px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.4rem', paddingRight: '0.2rem' }}>
                                        {detectedTransparentGS.length > 0 && (
                                            <div
                                                className={`detect-item ${removeTransparentLayers ? 'selected' : ''}`}
                                                onClick={() => setRemoveTransparentLayers(!removeTransparentLayers)}
                                                style={{ padding: '0.6rem 0.8rem', cursor: 'pointer' }}
                                            >
                                                <div className="detect-icon" style={{ width: '32px', height: '32px' }}><Layers size={16} /></div>
                                                <div className="detect-info">
                                                    <h4 style={{ fontSize: '0.85rem' }}>Transparent Watermark Layer</h4>
                                                    <p style={{ fontSize: '0.72rem' }}>Found opacity states ({detectedTransparentGS.join(', ')})</p>
                                                </div>
                                                <div className="detect-check">{removeTransparentLayers ? <CheckCircle2 size={18} style={{ color: 'var(--primary)' }} /> : <div className="circle-check" />}</div>
                                            </div>
                                        )}

                                        {detectedText.map(item => (
                                            <div
                                                key={item.text}
                                                className={`detect-item ${selectedText.has(item.text) ? 'selected' : ''}`}
                                                onClick={() => toggleTextSelection(item.text)}
                                                style={{ padding: '0.6rem 0.8rem', cursor: 'pointer' }}
                                            >
                                                <div className="detect-icon" style={{ width: '32px', height: '32px' }}><FileText size={16} /></div>
                                                <div className="detect-info">
                                                    <h4 style={{ fontSize: '0.85rem' }}>"{item.text}"</h4>
                                                    <p style={{ fontSize: '0.72rem' }}>{item.isAngled ? 'Angled/Diagonal • ' : ''}Found on {item.count} sample pages</p>
                                                </div>
                                                <div className="detect-check">{selectedText.has(item.text) ? <CheckCircle2 size={18} style={{ color: 'var(--primary)' }} /> : <div className="circle-check" />}</div>
                                            </div>
                                        ))}

                                        {detectedObjects.map(obj => (
                                            <div
                                                key={obj.id}
                                                className={`detect-item ${selectedObjects.has(obj.id) ? 'selected' : ''}`}
                                                onClick={() => toggleObjectSelection(obj.id)}
                                                style={{ padding: '0.6rem 0.8rem', cursor: 'pointer' }}
                                            >
                                                <div className="detect-icon" style={{ width: '32px', height: '32px' }}><Eraser size={16} /></div>
                                                <div className="detect-info">
                                                    <h4 style={{ fontSize: '0.85rem' }}>{obj.name}</h4>
                                                    <p style={{ fontSize: '0.72rem' }}>XObject Stamp (on {obj.count} pages)</p>
                                                </div>
                                                <div className="detect-check">{selectedObjects.has(obj.id) ? <CheckCircle2 size={18} style={{ color: 'var(--primary)' }} /> : <div className="circle-check" />}</div>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Custom Text Watermark Input & Quick Presets */}
                                    <div style={{ padding: '0.85rem', background: 'var(--bg-secondary, rgba(0,0,0,0.02))', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.4rem' }}>
                                            <Eraser size={14} style={{ color: 'var(--primary)' }} />
                                            <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>Custom Text / URL Scrubber</label>
                                        </div>
                                        <input
                                            type="text"
                                            placeholder="e.g. VTUSYNC.IN, VTUGO.IN, CONFIDENTIAL"
                                            value={targetText}
                                            onChange={(e) => setTargetText(e.target.value)}
                                            style={{
                                                width: '100%',
                                                padding: '0.5rem 0.7rem',
                                                borderRadius: '6px',
                                                border: '1px solid var(--border-color)',
                                                fontSize: '0.82rem',
                                                marginBottom: '0.5rem',
                                                background: 'var(--bg-white)',
                                                color: 'inherit'
                                            }}
                                        />
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
                                            {['VTUSYNC.IN', 'VTUGO.IN', 'VTUDEVELOPER', 'CONFIDENTIAL', 'DRAFT', 'SAMPLE', 'DO NOT COPY', 'WATERMARK'].map(preset => (
                                                <button
                                                    key={preset}
                                                    type="button"
                                                    onClick={() => setTargetText(prev => prev === preset ? '' : preset)}
                                                    style={{
                                                        padding: '0.2rem 0.5rem',
                                                        fontSize: '0.72rem',
                                                        borderRadius: '4px',
                                                        border: targetText === preset ? '1px solid var(--primary)' : '1px solid var(--border-color)',
                                                        background: targetText === preset ? 'rgba(37, 99, 235, 0.1)' : 'var(--bg-white)',
                                                        color: targetText === preset ? 'var(--primary)' : 'inherit',
                                                        cursor: 'pointer'
                                                    }}
                                                >
                                                    {preset}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Stubborn Watermark Filter Switches */}
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                            <Zap size={14} style={{ color: 'var(--primary)' }} />
                                            <span style={{ fontSize: '0.82rem', fontWeight: 700 }}>Stubborn Removal Engine</span>
                                        </div>

                                        <label style={{ fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                                            <input
                                                type="checkbox"
                                                checked={removeAngledText}
                                                onChange={(e) => setRemoveAngledText(e.target.checked)}
                                            />
                                            <span>Remove Angled / Diagonal Watermarks</span>
                                        </label>

                                        <label style={{ fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                                            <input
                                                type="checkbox"
                                                checked={removeTransparentLayers}
                                                onChange={(e) => setRemoveTransparentLayers(e.target.checked)}
                                            />
                                            <span>Remove Low-Opacity / Transparent Overlays</span>
                                        </label>

                                        <label style={{ fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                                            <input
                                                type="checkbox"
                                                checked={removeLightGrayWatermarks}
                                                onChange={(e) => setRemoveLightGrayWatermarks(e.target.checked)}
                                            />
                                            <span>Remove Light-Gray Vector & Text Watermarks</span>
                                        </label>

                                        <label style={{ fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                                            <input
                                                type="checkbox"
                                                checked={removeMarkedContent}
                                                onChange={(e) => setRemoveMarkedContent(e.target.checked)}
                                            />
                                            <span>Remove PDF Marked Content (/Watermark, /Artifact)</span>
                                        </label>

                                        <label style={{ fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', color: isUltraMode ? 'var(--primary)' : 'inherit' }}>
                                            <input
                                                type="checkbox"
                                                checked={isUltraMode}
                                                onChange={(e) => setIsUltraMode(e.target.checked)}
                                            />
                                            <span>Deep AI Inpainting (For Scanned / Flattened PDFs)</span>
                                        </label>
                                    </div>

                                    {/* User Custom Selected Boxes Summary */}
                                    {customBoxes.length > 0 && (
                                        <div style={{ padding: '0.6rem 0.8rem', background: 'rgba(239, 68, 68, 0.05)', borderRadius: '8px', border: '1px solid rgba(239, 68, 68, 0.2)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                            <span style={{ fontSize: '0.78rem', color: '#dc2626', fontWeight: 600 }}>
                                                {customBoxes.length} Custom Watermark {customBoxes.length === 1 ? 'Box' : 'Boxes'} active
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => setCustomBoxes([])}
                                                style={{ fontSize: '0.72rem', background: 'transparent', border: 'none', color: '#dc2626', cursor: 'pointer', textDecoration: 'underline' }}
                                            >
                                                Clear Boxes
                                            </button>
                                        </div>
                                    )}

                                    {/* Action Button & Progress */}
                                    <div style={{ marginTop: 'auto', paddingTop: '0.5rem' }}>
                                        {isProcessing ? (
                                            <div style={{ padding: '0.75rem', background: 'var(--bg-secondary, rgba(0,0,0,0.03))', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.4rem', fontSize: '0.8rem', fontWeight: 600 }}>
                                                    <span>{processStepText}</span>
                                                    <span>{processProgress}%</span>
                                                </div>
                                                <div style={{ width: '100%', height: '6px', background: 'rgba(0,0,0,0.1)', borderRadius: '3px', overflow: 'hidden' }}>
                                                    <div style={{ width: `${processProgress}%`, height: '100%', background: 'var(--primary)', transition: 'width 0.3s ease' }} />
                                                </div>
                                            </div>
                                        ) : (
                                            <AuthDownloadWrapper>
                                                <button
                                                    className="action-btn"
                                                    onClick={removeWatermarks}
                                                    style={{ width: '100%', padding: '0.85rem 1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', fontWeight: 700 }}
                                                >
                                                    <Eraser size={20} /> Remove Watermark & Download
                                                </button>
                                            </AuthDownloadWrapper>
                                        )}

                                        {complete && downloadUrl && (
                                            <div className="status-msg success" style={{ marginTop: '0.8rem', padding: '0.8rem', borderRadius: '8px', background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#059669', fontWeight: 700, fontSize: '0.85rem' }}>
                                                    <CheckCircle2 size={18} />
                                                    <span>Watermarks Stripped Successfully!</span>
                                                </div>
                                                <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.3rem', marginBottom: 0 }}>
                                                    Document is clean. If download didn't trigger, <a href={downloadUrl} download={`cleaned_${file.name}`} style={{ color: 'var(--primary)', fontWeight: 600, textDecoration: 'underline' }}>click here to download</a>.
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                </>
                            )}
                        </>
                    )}
                </aside>
            </main>

            <MarketingSection toolId="remover_tool" />
        </div>
    );
};

export default WatermarkRemoverTool;
