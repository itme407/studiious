import React, { useState, useEffect, useRef } from 'react';
import {
    Eraser,
    Download,
    Loader2,
    FileText,
    CheckCircle2,
    X,
    Zap,
    Eye,
    EyeOff,
    MousePointer,
    ZoomIn,
    ZoomOut,
    Sparkles,
    ChevronLeft,
    ChevronRight,
    Layers,
    ShieldCheck,
    Square,
    Type,
    Image as ImageIcon,
    RefreshCw
} from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';

import AuthDownloadWrapper from './AuthDownloadWrapper';
import MarketingSection from './MarketingSection';
import {
    scanPdfWatermarks,
    applyWatermarkRemovalToDoc,
    applyInpaintBoxesToDoc,
    applyNewWatermarkToDoc
} from '../utils/pdfWatermarkEngine';

pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;

const ReplaceWatermarkTool = () => {
    const [file, setFile] = useState(null);
    const [pdfDocProxy, setPdfDocProxy] = useState(null);
    const [numPages, setNumPages] = useState(0);
    const [currentPage, setCurrentPage] = useState(1);
    const [zoomScale, setZoomScale] = useState(1.1);

    // Progress & Output States
    const [isScanning, setIsScanning] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [processProgress, setProcessProgress] = useState(0);
    const [processStepText, setProcessStepText] = useState('');
    const [complete, setComplete] = useState(false);
    const [downloadUrl, setDownloadUrl] = useState(null);
    const [cleanedPageProxy, setCleanedPageProxy] = useState(null);

    // Interactive Preview Controls
    const [toolMode, setToolMode] = useState('box');
    const [showCleanedPreview, setShowCleanedPreview] = useState(false);
    const [customBoxes, setCustomBoxes] = useState([]);
    const [tempBox, setTempBox] = useState(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const [startPos, setStartPos] = useState({ x: 0, y: 0 });

    // Step 1: Detection & Removal Settings
    const [activeTab, setActiveTab] = useState('remove'); // 'remove' | 'add'
    const [detectedObjects, setDetectedObjects] = useState([]);
    const [detectedText, setDetectedText] = useState([]);
    const [detectedTransparentGS, setDetectedTransparentGS] = useState([]);
    const [selectedObjects, setSelectedObjects] = useState(new Set());
    const [selectedText, setSelectedText] = useState(new Set());
    const [targetText, setTargetText] = useState('');

    const [removeAngledText, setRemoveAngledText] = useState(true);
    const [removeTransparentLayers, setRemoveTransparentLayers] = useState(true);
    const [removeLightGrayWatermarks, setRemoveLightGrayWatermarks] = useState(true);
    const [removeMarkedContent, setRemoveMarkedContent] = useState(true);
    const [isUltraMode, setIsUltraMode] = useState(false);
    const [isCvLoaded, setIsCvLoaded] = useState(false);

    // Step 2: New Watermark Settings
    const [addType, setAddType] = useState('text');
    const [newText, setNewText] = useState('CONFIDENTIAL');
    const [newImageBytes, setNewImageBytes] = useState(null);
    const [newImageName, setNewImageName] = useState('');
    const [position, setPosition] = useState('diagonal');
    const [opacity, setOpacity] = useState(0.35);
    const [fontSize, setFontSize] = useState(50);
    const [color, setColor] = useState('#2563eb');
    const [rotation, setRotation] = useState(45);
    const [pageRange, setPageRange] = useState('');
    const [filePrefix, setFilePrefix] = useState('replaced_');

    const getOutputFilename = () => {
        const sanitizedPrefix = filePrefix.replace(/[<>:"/\\|?*]/g, '');
        return `${sanitizedPrefix}${file?.name || 'document.pdf'}`;
    };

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
            setCleanedPageProxy(null);
            setShowCleanedPreview(false);
            setCustomBoxes([]);
            setDetectedObjects([]);
            setDetectedText([]);
            setDetectedTransparentGS([]);
            setSelectedObjects(new Set());
            setSelectedText(new Set());
            setCurrentPage(1);

            try {
                const arrayBuffer = await selectedFile.arrayBuffer();
                const proxy = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
                setPdfDocProxy(proxy);
                setNumPages(proxy.numPages);

                setIsScanning(true);
                try {
                    const scanRes = await scanPdfWatermarks(selectedFile, proxy);
                    setDetectedTransparentGS(scanRes.detectedTransparentGS);
                    setDetectedText(scanRes.detectedText);
                    setDetectedObjects(scanRes.detectedObjects);
                    setSelectedObjects(scanRes.autoSelectedObj);
                    setSelectedText(scanRes.autoSelectedTxt);
                } catch (scanErr) {
                    console.error('Deep Scan error', scanErr);
                } finally {
                    setIsScanning(false);
                }
            } catch (err) {
                console.error('Error opening PDF preview', err);
                alert('Failed to load PDF preview. File might be password protected.');
            }
        }
    };

    const onNewImageChange = (e) => {
        const imgFile = e.target.files[0];
        if (imgFile && imgFile.type.startsWith('image/')) {
            setNewImageName(imgFile.name);
            const reader = new FileReader();
            reader.onload = (event) => setNewImageBytes(event.target.result);
            reader.readAsArrayBuffer(imgFile);
        }
    };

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
                await page.render({ canvasContext: context, viewport }).promise;
            } catch (err) {
                if (!isCancelled) console.error('Canvas render error', err);
            }
        };

        renderPage();
        return () => { isCancelled = true; };
    }, [pdfDocProxy, cleanedPageProxy, currentPage, zoomScale, showCleanedPreview]);

    const getRemovalOptions = () => ({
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
        removeAnnots: true
    });

    const getAddOptions = (targetIndicesOverride = null) => ({
        type: addType,
        text: newText,
        imageBytes: newImageBytes,
        position,
        opacity,
        fontSize,
        color,
        rotation,
        pageRange,
        targetIndicesOverride
    });

    // Instant single-page preview showing BOTH removal & replacement watermark
    const generateCleanedPreview = async () => {
        if (!file || !pdfDocProxy) return;
        try {
            const arrayBuffer = await file.arrayBuffer();
            const pdfDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });

            const singlePageDoc = await PDFDocument.create();
            const [copiedPage] = await singlePageDoc.copyPages(pdfDoc, [currentPage - 1]);
            singlePageDoc.addPage(copiedPage);

            await applyWatermarkRemovalToDoc(singlePageDoc, getRemovalOptions());
            await applyNewWatermarkToDoc(singlePageDoc, getAddOptions([0]));

            const previewBytes = await singlePageDoc.save();
            const previewProxy = await pdfjsLib.getDocument({ data: previewBytes }).promise;
            setCleanedPageProxy(previewProxy);
            setShowCleanedPreview(true);
        } catch (err) {
            console.error('Error generating replaced preview:', err);
            alert('Could not generate instant preview. You can still proceed to Remove & Add Watermark.');
        }
    };

    // Single-pass Remove Old + Add New Watermark & Download
    const replaceWatermarks = async () => {
        if (!file) return;
        if (addType === 'image' && !newImageBytes) {
            alert('Please select an image for the new watermark or switch to Text mode.');
            return;
        }

        setIsProcessing(true);
        setProcessProgress(15);
        setProcessStepText('Scanning PDF structure and graphics layers...');

        try {
            const arrayBuffer = await file.arrayBuffer();
            let pdfDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });

            setProcessProgress(40);
            setProcessStepText('Removing existing watermarks & transparent layers...');
            await applyWatermarkRemovalToDoc(pdfDoc, getRemovalOptions());

            if (isUltraMode && (isCvLoaded || customBoxes.length > 0)) {
                setProcessProgress(65);
                setProcessStepText('Applying Deep AI inpainting to selected areas...');
                pdfDoc = await applyInpaintBoxesToDoc(pdfDoc, customBoxes);
            }

            setProcessProgress(80);
            setProcessStepText('Stamping your new watermark across pages...');
            await applyNewWatermarkToDoc(pdfDoc, getAddOptions());

            setProcessProgress(95);
            setProcessStepText('Finalizing PDF download...');
            const finalPdfBytes = await pdfDoc.save();

            const blob = new Blob([finalPdfBytes], { type: 'application/pdf' });
            const url = URL.createObjectURL(blob);
            setDownloadUrl(url);

            const link = document.createElement('a');
            link.href = url;
            link.download = getOutputFilename();
            link.click();

            setProcessProgress(100);
            setComplete(true);
        } catch (error) {
            console.error('Error during watermark replacement:', error);
            alert(`Operation failed: ${error.message}`);
        } finally {
            setIsProcessing(false);
        }
    };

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
        setTempBox({
            left: Math.min(startPos.x, currentX),
            top: Math.min(startPos.y, currentY),
            width: Math.abs(currentX - startPos.x),
            height: Math.abs(currentY - startPos.y)
        });
    };

    const handlePointerUp = () => {
        if (!isDrawing || !canvasContainerRef.current || !tempBox) return;
        setIsDrawing(false);

        if (tempBox.width > 12 && tempBox.height > 12) {
            const rect = canvasContainerRef.current.getBoundingClientRect();
            setCustomBoxes(prev => [
                ...prev,
                {
                    id: Date.now(),
                    page: currentPage,
                    x: tempBox.left / rect.width,
                    y: tempBox.top / rect.height,
                    w: tempBox.width / rect.width,
                    h: tempBox.height / rect.height,
                    applyToAll: true
                }
            ]);
        }
        setTempBox(null);
    };

    const removeBox = (boxId) => setCustomBoxes(prev => prev.filter(b => b.id !== boxId));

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
        setSelectedText(new Set(detectedText.map(t => t.text)));
        setSelectedObjects(new Set(detectedObjects.map(o => o.id)));
        setRemoveAngledText(true);
        setRemoveTransparentLayers(true);
        setRemoveLightGrayWatermarks(true);
        setRemoveMarkedContent(true);
    };

    return (
        <div className="tool-content animate-fadeIn">
            <main className="main-layout" style={{ maxWidth: '1360px', margin: '0 auto', gap: '1.5rem' }}>
                {/* Left Column: Interactive PDF Preview Canvas */}
                <section>
                    {!file ? (
                        <div className="glass-card clickable" onClick={() => document.getElementById('replace-upload').click()}>
                            <div className="upload-zone" style={{ padding: '6rem 2rem' }}>
                                <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'rgba(37, 99, 235, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary)', marginBottom: '1rem' }}>
                                    <RefreshCw size={32} />
                                </div>
                                <div className="huge-select-btn">Select PDF to Remove & Replace Watermark</div>
                                <p className="upload-subtext" style={{ fontSize: '0.95rem' }}>or drag & drop PDF here</p>
                                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
                                    <span style={{ fontSize: '0.78rem', padding: '0.2rem 0.6rem', background: 'rgba(37, 99, 235, 0.08)', borderRadius: '12px', color: 'var(--primary)', fontWeight: 600 }}>
                                        ⚡ Strip Old + Stamp New in One Pass
                                    </span>
                                </div>
                                <input type="file" id="replace-upload" hidden accept=".pdf" onChange={onFileChange} />
                            </div>
                        </div>
                    ) : (
                        <div className="glass-card" style={{ padding: '1.25rem' }}>
                            {/* Document Header & Page Navigation */}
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

                            {/* Toolbar */}
                            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '1rem', background: 'var(--bg-secondary, rgba(0,0,0,0.02))', padding: '0.6rem 0.8rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <button
                                        type="button"
                                        onClick={() => setToolMode('box')}
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '0.4rem',
                                            padding: '0.45rem 0.8rem',
                                            borderRadius: '6px',
                                            fontSize: '0.82rem',
                                            fontWeight: 600,
                                            border: toolMode === 'box' ? '1px solid var(--primary)' : '1px solid var(--border-color)',
                                            background: toolMode === 'box' ? 'var(--primary)' : 'var(--bg-white)',
                                            color: toolMode === 'box' ? '#ffffff' : 'inherit',
                                            cursor: 'pointer'
                                        }}
                                    >
                                        <Square size={14} /> Drag to Select Area
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setToolMode('pan')}
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '0.4rem',
                                            padding: '0.45rem 0.8rem',
                                            borderRadius: '6px',
                                            fontSize: '0.82rem',
                                            fontWeight: 600,
                                            border: toolMode === 'pan' ? '1px solid var(--primary)' : '1px solid var(--border-color)',
                                            background: toolMode === 'pan' ? 'var(--primary)' : 'var(--bg-white)',
                                            color: toolMode === 'pan' ? '#ffffff' : 'inherit',
                                            cursor: 'pointer'
                                        }}
                                    >
                                        <MousePointer size={14} /> Scroll / View
                                    </button>
                                </div>

                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    {showCleanedPreview ? (
                                        <button
                                            type="button"
                                            onClick={() => setShowCleanedPreview(false)}
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '0.4rem',
                                                padding: '0.45rem 0.9rem',
                                                borderRadius: '6px',
                                                fontSize: '0.82rem',
                                                fontWeight: 600,
                                                background: '#10b981',
                                                color: '#ffffff',
                                                border: 'none',
                                                cursor: 'pointer'
                                            }}
                                        >
                                            <Eye size={15} /> Viewing Result (Back to Original)
                                        </button>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={generateCleanedPreview}
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '0.4rem',
                                                padding: '0.45rem 0.9rem',
                                                borderRadius: '6px',
                                                fontSize: '0.82rem',
                                                fontWeight: 600,
                                                background: 'rgba(37, 99, 235, 0.1)',
                                                color: 'var(--primary)',
                                                border: '1px solid rgba(37, 99, 235, 0.25)',
                                                cursor: 'pointer'
                                            }}
                                        >
                                            <EyeOff size={15} /> Preview Final Result
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* Interactive PDF Canvas */}
                            <div
                                style={{
                                    maxHeight: '720px',
                                    overflow: 'auto',
                                    background: '#e2e8f0',
                                    borderRadius: '8px',
                                    display: 'flex',
                                    justifyContent: 'center',
                                    padding: '1.5rem',
                                    position: 'relative',
                                    userSelect: 'none'
                                }}
                            >
                                <div
                                    ref={canvasContainerRef}
                                    onPointerDown={handlePointerDown}
                                    onPointerMove={handlePointerMove}
                                    onPointerUp={handlePointerUp}
                                    style={{
                                        position: 'relative',
                                        boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
                                        cursor: toolMode === 'box' ? 'crosshair' : 'default',
                                        display: 'inline-block',
                                        background: '#ffffff'
                                    }}
                                >
                                    <canvas ref={canvasRef} style={{ display: 'block', maxWidth: '100%', height: 'auto' }} />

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

                            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center', marginTop: '0.6rem', marginBottom: 0 }}>
                                💡 Tip: Configure old watermark removal and your new watermark in the right panel, then preview or download in one click.
                            </p>
                        </div>
                    )}
                </section>

                {/* Right Column: Unified Remove & Add Watermark Hub */}
                <aside className="glass-card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
                        <ShieldCheck size={22} style={{ color: 'var(--primary)' }} />
                        <div>
                            <h3 style={{ fontSize: '1.05rem', margin: 0, fontWeight: 700 }}>Remove & Replace Watermark</h3>
                            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>Strip old watermarks & stamp new one in one pass</p>
                        </div>
                    </div>

                    {!file ? (
                        <div style={{ fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: '1.6' }}>
                            <p style={{ marginBottom: '1rem' }}>
                                Complete 2-in-1 watermark replacement directly in your browser:
                            </p>
                            <ul style={{ paddingLeft: '1.2rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                <li><b>Step 1 — Strip Existing Watermarks:</b> Auto-detects diagonal text, transparent/pastel vectors, repeating XObjects, and header/footer domains.</li>
                                <li><b>Step 2 — Stamp New Watermark:</b> Add your own text or logo image with custom opacity, rotation, color, position, and page range.</li>
                                <li><b>One-Click Output:</b> Downloads a single clean, re-watermarked PDF while keeping original text and equations intact.</li>
                            </ul>
                        </div>
                    ) : isScanning ? (
                        <div style={{ textAlign: 'center', padding: '1.5rem 0' }}>
                            <Loader2 className="animate-spin" size={36} style={{ color: 'var(--primary)', margin: '0 auto 0.75rem' }} />
                            <h4 style={{ fontSize: '0.95rem', fontWeight: 600 }}>Deep Scanning Document...</h4>
                            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Analyzing layers, graphic states, and text streams</p>
                        </div>
                    ) : (
                        <>
                            {/* 2-Step Tabs */}
                            <div className="toggle-group" style={{ marginBottom: '0.25rem' }}>
                                <button
                                    type="button"
                                    className={`toggle-btn ${activeTab === 'remove' ? 'active' : ''}`}
                                    onClick={() => setActiveTab('remove')}
                                >
                                    <Eraser size={14} /> 1. Remove Old
                                </button>
                                <button
                                    type="button"
                                    className={`toggle-btn ${activeTab === 'add' ? 'active' : ''}`}
                                    onClick={() => setActiveTab('add')}
                                >
                                    <Sparkles size={14} /> 2. Add New
                                </button>
                            </div>

                            {activeTab === 'remove' ? (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                                    <div style={{ padding: '0.75rem', background: 'rgba(37, 99, 235, 0.05)', borderRadius: '10px', border: '1px solid rgba(37, 99, 235, 0.15)' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.3rem' }}>
                                            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                                <Sparkles size={15} /> {detectedText.length + detectedObjects.length + (detectedTransparentGS.length > 0 ? 1 : 0)} Watermarks Found
                                            </span>
                                            <button
                                                type="button"
                                                onClick={selectAllDetections}
                                                style={{ fontSize: '0.72rem', background: 'transparent', border: 'none', color: 'var(--primary)', fontWeight: 600, cursor: 'pointer', textDecoration: 'underline' }}
                                            >
                                                Select All
                                            </button>
                                        </div>
                                        <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)', margin: 0 }}>
                                            Auto-targeted diagonal text, low-opacity layers & repeating objects.
                                        </p>
                                    </div>

                                    <div style={{ maxHeight: '165px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.4rem', paddingRight: '0.2rem' }}>
                                        {detectedTransparentGS.length > 0 && (
                                            <div
                                                className={`detect-item ${removeTransparentLayers ? 'selected' : ''}`}
                                                onClick={() => setRemoveTransparentLayers(!removeTransparentLayers)}
                                                style={{ padding: '0.55rem 0.75rem', cursor: 'pointer' }}
                                            >
                                                <div className="detect-icon" style={{ width: '30px', height: '30px' }}><Layers size={15} /></div>
                                                <div className="detect-info">
                                                    <h4 style={{ fontSize: '0.83rem' }}>Transparent Watermark Layer</h4>
                                                    <p style={{ fontSize: '0.7rem' }}>Opacity states ({detectedTransparentGS.join(', ')})</p>
                                                </div>
                                                <div className="detect-check">{removeTransparentLayers ? <CheckCircle2 size={17} style={{ color: 'var(--primary)' }} /> : <div className="circle-check" />}</div>
                                            </div>
                                        )}

                                        {detectedText.map(item => (
                                            <div
                                                key={item.text}
                                                className={`detect-item ${selectedText.has(item.text) ? 'selected' : ''}`}
                                                onClick={() => toggleTextSelection(item.text)}
                                                style={{ padding: '0.55rem 0.75rem', cursor: 'pointer' }}
                                            >
                                                <div className="detect-icon" style={{ width: '30px', height: '30px' }}><FileText size={15} /></div>
                                                <div className="detect-info">
                                                    <h4 style={{ fontSize: '0.83rem' }}>"{item.text}"</h4>
                                                    <p style={{ fontSize: '0.7rem' }}>{item.isAngled ? 'Angled/Diagonal • ' : ''}Found on {item.count} sample pages</p>
                                                </div>
                                                <div className="detect-check">{selectedText.has(item.text) ? <CheckCircle2 size={17} style={{ color: 'var(--primary)' }} /> : <div className="circle-check" />}</div>
                                            </div>
                                        ))}

                                        {detectedObjects.map(obj => (
                                            <div
                                                key={obj.id}
                                                className={`detect-item ${selectedObjects.has(obj.id) ? 'selected' : ''}`}
                                                onClick={() => toggleObjectSelection(obj.id)}
                                                style={{ padding: '0.55rem 0.75rem', cursor: 'pointer' }}
                                            >
                                                <div className="detect-icon" style={{ width: '30px', height: '30px' }}><Eraser size={15} /></div>
                                                <div className="detect-info">
                                                    <h4 style={{ fontSize: '0.83rem' }}>{obj.name}</h4>
                                                    <p style={{ fontSize: '0.7rem' }}>XObject Stamp (on {obj.count} pages)</p>
                                                </div>
                                                <div className="detect-check">{selectedObjects.has(obj.id) ? <CheckCircle2 size={17} style={{ color: 'var(--primary)' }} /> : <div className="circle-check" />}</div>
                                            </div>
                                        ))}
                                    </div>

                                    <div style={{ padding: '0.75rem', background: 'var(--bg-secondary, rgba(0,0,0,0.02))', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                                        <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '0.35rem' }}>Custom Text / URL Scrubber</label>
                                        <input
                                            type="text"
                                            placeholder="e.g. AZ Documents, www.azdocuments.in"
                                            value={targetText}
                                            onChange={(e) => setTargetText(e.target.value)}
                                            style={{
                                                width: '100%',
                                                padding: '0.45rem 0.65rem',
                                                borderRadius: '6px',
                                                border: '1px solid var(--border-color)',
                                                fontSize: '0.8rem',
                                                marginBottom: '0.45rem',
                                                background: 'var(--bg-white)',
                                                color: 'inherit'
                                            }}
                                        />
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem' }}>
                                            {['VTUSYNC.IN', 'VTUGO.IN', 'CONFIDENTIAL', 'DRAFT', 'SAMPLE', 'DO NOT COPY'].map(preset => (
                                                <button
                                                    key={preset}
                                                    type="button"
                                                    onClick={() => setTargetText(prev => prev === preset ? '' : preset)}
                                                    style={{
                                                        padding: '0.18rem 0.45rem',
                                                        fontSize: '0.7rem',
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

                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                            <Zap size={14} style={{ color: 'var(--primary)' }} />
                                            <span style={{ fontSize: '0.8rem', fontWeight: 700 }}>Stubborn Removal Engine</span>
                                        </div>
                                        <label style={{ fontSize: '0.76rem', display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                                            <input type="checkbox" checked={removeAngledText} onChange={(e) => setRemoveAngledText(e.target.checked)} />
                                            <span>Remove Angled / Diagonal Watermarks</span>
                                        </label>
                                        <label style={{ fontSize: '0.76rem', display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                                            <input type="checkbox" checked={removeTransparentLayers} onChange={(e) => setRemoveTransparentLayers(e.target.checked)} />
                                            <span>Remove Low-Opacity / Transparent Overlays</span>
                                        </label>
                                        <label style={{ fontSize: '0.76rem', display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                                            <input type="checkbox" checked={removeLightGrayWatermarks} onChange={(e) => setRemoveLightGrayWatermarks(e.target.checked)} />
                                            <span>Remove Light-Gray Vector & Text Watermarks</span>
                                        </label>
                                        <label style={{ fontSize: '0.76rem', display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                                            <input type="checkbox" checked={removeMarkedContent} onChange={(e) => setRemoveMarkedContent(e.target.checked)} />
                                            <span>Remove PDF Marked Content (/Watermark)</span>
                                        </label>
                                        <label style={{ fontSize: '0.76rem', display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', color: isUltraMode ? 'var(--primary)' : 'inherit' }}>
                                            <input type="checkbox" checked={isUltraMode} onChange={(e) => setIsUltraMode(e.target.checked)} />
                                            <span>Deep AI Inpainting (Scanned / Flattened PDFs)</span>
                                        </label>
                                    </div>

                                    {customBoxes.length > 0 && (
                                        <div style={{ padding: '0.5rem 0.75rem', background: 'rgba(239, 68, 68, 0.05)', borderRadius: '8px', border: '1px solid rgba(239, 68, 68, 0.2)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                            <span style={{ fontSize: '0.76rem', color: '#dc2626', fontWeight: 600 }}>
                                                {customBoxes.length} Custom {customBoxes.length === 1 ? 'Box' : 'Boxes'} active
                                            </span>
                                            <button type="button" onClick={() => setCustomBoxes([])} style={{ fontSize: '0.7rem', background: 'transparent', border: 'none', color: '#dc2626', cursor: 'pointer', textDecoration: 'underline' }}>
                                                Clear Boxes
                                            </button>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                /* Step 2: Add New Watermark Settings */
                                <div className="controls-group" style={{ gap: '0.85rem' }}>
                                    <div className="control-item">
                                        <label>New Watermark Type</label>
                                        <div className="toggle-group">
                                            <button type="button" className={`toggle-btn ${addType === 'text' ? 'active' : ''}`} onClick={() => setAddType('text')}>
                                                <Type size={14} /> Text
                                            </button>
                                            <button type="button" className={`toggle-btn ${addType === 'image' ? 'active' : ''}`} onClick={() => setAddType('image')}>
                                                <ImageIcon size={14} /> Image
                                            </button>
                                        </div>
                                    </div>

                                    {addType === 'text' ? (
                                        <div className="control-item">
                                            <label>Watermark Text</label>
                                            <input type="text" value={newText} onChange={(e) => setNewText(e.target.value)} placeholder="Enter new watermark text" />
                                        </div>
                                    ) : (
                                        <div className="control-item">
                                            <label>Watermark Image (PNG / JPG)</label>
                                            <input type="file" accept="image/*" onChange={onNewImageChange} />
                                            {newImageName && <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '4px' }}>Selected: {newImageName}</p>}
                                        </div>
                                    )}

                                    <div className="control-item">
                                        <label>Position</label>
                                        <select
                                            value={position}
                                            onChange={(e) => {
                                                const nextPos = e.target.value;
                                                setPosition(nextPos);
                                                if (nextPos === 'diagonal' && Number(rotation) === 0) {
                                                    setRotation(45);
                                                }
                                            }}
                                        >
                                            <option value="diagonal">Diagonal (Center)</option>
                                            <option value="center">Center</option>
                                            <option value="top-left">Top Left</option>
                                            <option value="top-right">Top Right</option>
                                            <option value="bottom-left">Bottom Left</option>
                                            <option value="bottom-right">Bottom Right</option>
                                        </select>
                                    </div>

                                    <div className="control-item">
                                        <div className="label-row"><label>Opacity</label><span>{Math.round(opacity * 100)}%</span></div>
                                        <input type="range" min="0.05" max="1" step="0.05" value={opacity} onChange={(e) => setOpacity(e.target.value)} />
                                    </div>

                                    <div className="control-item">
                                        <div className="label-row"><label>{addType === 'text' ? 'Font Size' : 'Image Scale'}</label><span>{fontSize}</span></div>
                                        <input type="range" min="10" max="200" value={fontSize} onChange={(e) => setFontSize(e.target.value)} />
                                    </div>

                                    {addType === 'text' && (
                                        <div className="control-item">
                                            <label>Color</label>
                                            <div className="color-row">
                                                <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
                                                <code>{color.toUpperCase()}</code>
                                            </div>
                                        </div>
                                    )}

                                    <div className="control-item">
                                        <div className="label-row"><label>Rotation</label><span>{rotation}°</span></div>
                                        <input type="range" min="-180" max="180" value={rotation} onChange={(e) => setRotation(Number(e.target.value))} />
                                        <div style={{ display: 'flex', gap: '6px', marginTop: '6px', flexWrap: 'wrap' }}>
                                            {[-45, 0, 45, 90].map((preset) => (
                                                <button
                                                    key={preset}
                                                    type="button"
                                                    onClick={() => setRotation(preset)}
                                                    style={{
                                                        padding: '2px 8px',
                                                        fontSize: '0.75rem',
                                                        borderRadius: '6px',
                                                        border: Number(rotation) === preset ? '1px solid #2563eb' : '1px solid #cbd5e1',
                                                        background: Number(rotation) === preset ? '#eff6ff' : '#fff',
                                                        color: Number(rotation) === preset ? '#1d4ed8' : '#475569',
                                                        cursor: 'pointer'
                                                    }}
                                                >
                                                    {preset}°
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="control-item">
                                        <label>Apply New Watermark to Pages</label>
                                        <input type="text" value={pageRange} onChange={(e) => setPageRange(e.target.value)} placeholder="e.g. 1-5, 8 (blank = all)" />
                                    </div>

                                    <div className="control-item">
                                        <div className="label-row">
                                            <label>Output Filename Prefix</label>
                                            <div style={{ display: 'flex', gap: '4px' }}>
                                                <button
                                                    type="button"
                                                    onClick={() => setFilePrefix('')}
                                                    style={{
                                                        padding: '1px 6px',
                                                        fontSize: '0.7rem',
                                                        borderRadius: '4px',
                                                        border: filePrefix === '' ? '1px solid #2563eb' : '1px solid #cbd5e1',
                                                        background: filePrefix === '' ? '#eff6ff' : '#fff',
                                                        color: filePrefix === '' ? '#1d4ed8' : '#475569',
                                                        cursor: 'pointer'
                                                    }}
                                                    title="Keep exact original filename"
                                                >
                                                    Keep Original
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setFilePrefix('replaced_')}
                                                    style={{
                                                        padding: '1px 6px',
                                                        fontSize: '0.7rem',
                                                        borderRadius: '4px',
                                                        border: filePrefix === 'replaced_' ? '1px solid #2563eb' : '1px solid #cbd5e1',
                                                        background: filePrefix === 'replaced_' ? '#eff6ff' : '#fff',
                                                        color: filePrefix === 'replaced_' ? '#1d4ed8' : '#475569',
                                                        cursor: 'pointer'
                                                    }}
                                                >
                                                    replaced_
                                                </button>
                                            </div>
                                        </div>
                                        <input
                                            type="text"
                                            value={filePrefix}
                                            onChange={(e) => setFilePrefix(e.target.value)}
                                            placeholder="e.g. vtuwise.in_ (leave blank to keep original)"
                                        />
                                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '4px', wordBreak: 'break-all' }}>
                                            Output: <strong style={{ color: 'var(--text-primary, #1e293b)' }}>{getOutputFilename()}</strong>
                                        </div>
                                    </div>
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
                                            onClick={replaceWatermarks}
                                            disabled={addType === 'image' && !newImageBytes}
                                            style={{ width: '100%', padding: '0.85rem 1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', fontWeight: 700 }}
                                        >
                                            <RefreshCw size={18} /> Remove Old & Add New Watermark
                                        </button>
                                    </AuthDownloadWrapper>
                                )}

                                {complete && downloadUrl && (
                                    <div className="status-msg success" style={{ marginTop: '0.8rem', padding: '0.8rem', borderRadius: '8px', background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#059669', fontWeight: 700, fontSize: '0.85rem' }}>
                                            <CheckCircle2 size={18} />
                                            <span>Watermark Replaced Successfully!</span>
                                        </div>
                                        <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.3rem', marginBottom: 0 }}>
                                            If download didn't start, <a href={downloadUrl} download={getOutputFilename()} style={{ color: 'var(--primary)', fontWeight: 600, textDecoration: 'underline' }}>click here to download ({getOutputFilename()})</a>.
                                        </p>
                                    </div>
                                )}
                            </div>
                        </>
                    )}
                </aside>
            </main>

            <MarketingSection toolId="replace_watermark" />
        </div>
    );
};

export default ReplaceWatermarkTool;
