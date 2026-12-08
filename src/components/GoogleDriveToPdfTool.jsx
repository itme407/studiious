import React, { useState, useMemo } from 'react';
import {
    Link2,
    Download,
    ExternalLink,
    FileText,
    CheckCircle2,
    AlertCircle,
    Settings,
    Clipboard,
    X,
    Eye,
    EyeOff,
    Loader2,
    Copy,
    Check,
    Presentation,
    Table,
    HardDrive
} from 'lucide-react';

import AuthDownloadWrapper from './AuthDownloadWrapper';
import MarketingSection from './MarketingSection';

/**
 * Parse a Google Drive, Docs, Slides, or Sheets URL into structured metadata.
 */
function parseGoogleDriveUrl(rawUrl) {
    const trimmed = (rawUrl || '').trim();
    if (!trimmed) return null;

    let url;
    try {
        url = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    } catch {
        return { error: 'Please enter a valid URL.' };
    }

    const host = url.hostname.toLowerCase();
    const isGoogleDriveHost =
        host === 'drive.google.com' ||
        host === 'docs.google.com' ||
        host.endsWith('.drive.google.com') ||
        host.endsWith('.docs.google.com');

    if (!isGoogleDriveHost) {
        return { error: 'Please enter a Google Drive, Google Docs, Google Slides, or Google Sheets URL.' };
    }

    const path = url.pathname;
    let type = 'drive';
    if (host.includes('docs.google.com')) {
        if (path.includes('/document/')) type = 'docs';
        else if (path.includes('/presentation/')) type = 'slides';
        else if (path.includes('/spreadsheets/')) type = 'sheets';
    }

    // Extract file ID from /d/<ID> or ?id=<ID>
    let fileId = null;
    const dMatch = path.match(/\/d\/([a-zA-Z0-9_-]{10,})/);
    if (dMatch) {
        fileId = dMatch[1];
    } else if (url.searchParams.get('id')) {
        fileId = url.searchParams.get('id');
    }

    if (!fileId) {
        return { error: 'Could not find a valid Google Drive file ID in this URL.' };
    }

    // Optional gid for Google Sheets
    let gid = url.searchParams.get('gid');
    if (!gid && url.hash) {
        const gidMatch = url.hash.match(/gid=(\d+)/);
        if (gidMatch) gid = gidMatch[1];
    }

    return {
        type,
        fileId,
        gid: gid || null,
        originalUrl: url.toString(),
    };
}

const TYPE_META = {
    docs: { label: 'Google Docs', Icon: FileText, color: '#2563EB' },
    slides: { label: 'Google Slides', Icon: Presentation, color: '#F59E0B' },
    sheets: { label: 'Google Sheets', Icon: Table, color: '#10B981' },
    drive: { label: 'Google Drive File', Icon: HardDrive, color: '#4F46E5' },
};

const GoogleDriveToPdfTool = () => {
    const [urlInput, setUrlInput] = useState('');
    const [showPreview, setShowPreview] = useState(true);
    const [isConverting, setIsConverting] = useState(false);
    const [converted, setConverted] = useState(false);
    const [copiedLink, setCopiedLink] = useState(false);
    const [error, setError] = useState('');

    // Google Sheets export options
    const [paperSize, setPaperSize] = useState('A4');
    const [orientation, setOrientation] = useState('portrait');
    const [fitToWidth, setFitToWidth] = useState(true);
    const [showGridlines, setShowGridlines] = useState(true);
    const [authUser, setAuthUser] = useState(''); // '' | '0' | '1' | '2'

    const parsed = useMemo(() => {
        if (!urlInput.trim()) return null;
        return parseGoogleDriveUrl(urlInput);
    }, [urlInput]);

    const urls = useMemo(() => {
        if (!parsed || parsed.error) return null;
        const { type, fileId, gid } = parsed;

        const authSuffix = authUser !== '' ? `&authuser=${authUser}` : '';
        const authQuery = authUser !== '' ? `?authuser=${authUser}` : '';

        if (type === 'docs') {
            return {
                previewUrl: `https://docs.google.com/document/d/${fileId}/preview`,
                exportUrl: `https://docs.google.com/document/d/${fileId}/export?format=pdf${authSuffix}`,
                viewUrl: `https://docs.google.com/document/d/${fileId}/view${authQuery}`,
            };
        }
        if (type === 'slides') {
            return {
                previewUrl: `https://docs.google.com/presentation/d/${fileId}/preview`,
                exportUrl: `https://docs.google.com/presentation/d/${fileId}/export/pdf${authQuery}`,
                viewUrl: `https://docs.google.com/presentation/d/${fileId}/view${authQuery}`,
            };
        }
        if (type === 'sheets') {
            const params = new URLSearchParams({
                format: 'pdf',
                size: paperSize,
                portrait: String(orientation === 'portrait'),
                fitw: String(fitToWidth),
                gridlines: String(showGridlines),
            });
            if (gid) params.set('gid', gid);
            if (authUser !== '') params.set('authuser', authUser);
            return {
                previewUrl: `https://docs.google.com/spreadsheets/d/${fileId}/preview`,
                exportUrl: `https://docs.google.com/spreadsheets/d/${fileId}/export?${params.toString()}`,
                viewUrl: `https://docs.google.com/spreadsheets/d/${fileId}/view${authQuery}`,
            };
        }
        return {
            previewUrl: `https://drive.google.com/file/d/${fileId}/preview`,
            exportUrl: `https://drive.google.com/uc?export=download&id=${fileId}${authSuffix}`,
            viewUrl: `https://drive.google.com/file/d/${fileId}/view${authQuery}`,
        };
    }, [parsed, paperSize, orientation, fitToWidth, showGridlines, authUser]);

    const handlePaste = async () => {
        setError('');
        try {
            const text = await navigator.clipboard.readText();
            if (text) {
                setUrlInput(text.trim());
                setConverted(false);
            }
        } catch {
            setError('Clipboard access was denied. Please paste the URL manually with Ctrl+V.');
        }
    };

    const handleClear = () => {
        setUrlInput('');
        setConverted(false);
        setError('');
        setCopiedLink(false);
    };

    const handleConvert = () => {
        if (!parsed || parsed.error || !urls) {
            setError(parsed?.error || 'Please paste a valid Google Drive, Docs, Slides, or Sheets URL.');
            return;
        }

        setError('');
        setIsConverting(true);
        setConverted(false);

        setTimeout(() => {
            const link = document.createElement('a');
            link.href = urls.exportUrl;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            setIsConverting(false);
            setConverted(true);
        }, 450);
    };

    const handleCopyExportUrl = async () => {
        if (!urls?.exportUrl) return;
        try {
            await navigator.clipboard.writeText(urls.exportUrl);
            setCopiedLink(true);
            setTimeout(() => setCopiedLink(false), 2000);
        } catch {
            setError('Could not copy link to clipboard.');
        }
    };

    const activeMeta = parsed && !parsed.error ? TYPE_META[parsed.type] : null;
    const ActiveTypeIcon = activeMeta?.Icon || FileText;

    return (
        <div className="tool-content animate-fadeIn">
            <main className="main-layout">
                <section>
                    <div className="glass-card" style={{ padding: '1.5rem' }}>
                        <div style={{ marginBottom: '1rem' }}>
                            <label
                                htmlFor="gdrive-url-input"
                                style={{
                                    display: 'block',
                                    fontWeight: 600,
                                    marginBottom: '0.5rem',
                                    fontSize: '0.95rem',
                                }}
                            >
                                Paste Google Drive, Docs, Slides, or Sheets Link
                            </label>
                            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                                <div style={{ position: 'relative', flex: 1, minWidth: '240px' }}>
                                    <Link2
                                        size={18}
                                        style={{
                                            position: 'absolute',
                                            left: '0.85rem',
                                            top: '50%',
                                            transform: 'translateY(-50%)',
                                            color: 'var(--text-muted)',
                                        }}
                                    />
                                    <input
                                        id="gdrive-url-input"
                                        type="url"
                                        value={urlInput}
                                        onChange={(e) => {
                                            setUrlInput(e.target.value);
                                            setConverted(false);
                                            setError('');
                                        }}
                                        placeholder="https://docs.google.com/presentation/d/... or https://drive.google.com/file/d/..."
                                        style={{
                                            width: '100%',
                                            padding: '0.85rem 2.4rem 0.85rem 2.6rem',
                                            borderRadius: '10px',
                                            border: '1px solid var(--border-color)',
                                            background: 'var(--bg-white)',
                                            color: 'var(--text-main)',
                                            fontSize: '0.92rem',
                                        }}
                                    />
                                    {urlInput && (
                                        <button
                                            type="button"
                                            onClick={handleClear}
                                            className="icon-btn"
                                            title="Clear URL"
                                            style={{
                                                position: 'absolute',
                                                right: '0.5rem',
                                                top: '50%',
                                                transform: 'translateY(-50%)',
                                            }}
                                        >
                                            <X size={16} />
                                        </button>
                                    )}
                                </div>
                                <button
                                    type="button"
                                    onClick={handlePaste}
                                    className="toggle-btn"
                                    style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '0.4rem',
                                        padding: '0 1rem',
                                        border: '1px solid var(--border-color)',
                                        borderRadius: '10px',
                                        background: 'var(--bg-white)',
                                        color: 'var(--text-main)',
                                        fontWeight: 600,
                                        minHeight: '46px',
                                    }}
                                >
                                    <Clipboard size={16} /> Paste
                                </button>
                            </div>
                            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.5rem', marginBottom: 0 }}>
                                Supports shareable links from Google Docs, Google Slides, Google Sheets, and Google Drive files.
                            </p>
                        </div>

                        {(error || parsed?.error) && (
                            <div
                                className="status-msg error"
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.5rem',
                                    color: '#dc2626',
                                    background: '#fef2f2',
                                    border: '1px solid #fecaca',
                                    padding: '0.75rem 1rem',
                                    borderRadius: '8px',
                                    marginBottom: '1rem',
                                    fontSize: '0.88rem',
                                }}
                            >
                                <AlertCircle size={16} />
                                <span>{error || parsed?.error}</span>
                            </div>
                        )}

                        {activeMeta && urls ? (
                            <div style={{ marginTop: '1rem' }}>
                                <div
                                    style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        padding: '0.75rem 1rem',
                                        borderRadius: '10px',
                                        background: 'var(--bg-color)',
                                        border: '1px solid var(--border-color)',
                                        marginBottom: '1rem',
                                        flexWrap: 'wrap',
                                        gap: '0.5rem',
                                    }}
                                >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                                        <ActiveTypeIcon size={20} color={activeMeta.color} />
                                        <div>
                                            <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{activeMeta.label}</div>
                                            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                                                ID: {parsed.fileId}
                                            </div>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setShowPreview((prev) => !prev)}
                                        className="toggle-btn"
                                        style={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '0.35rem',
                                            padding: '0.4rem 0.75rem',
                                            borderRadius: '8px',
                                            border: '1px solid var(--border-color)',
                                            background: 'var(--bg-white)',
                                            color: 'var(--text-main)',
                                            fontSize: '0.82rem',
                                        }}
                                    >
                                        {showPreview ? <EyeOff size={15} /> : <Eye size={15} />}
                                        {showPreview ? 'Hide Preview' : 'Show Preview'}
                                    </button>
                                </div>

                                {showPreview && (
                                    <div
                                        style={{
                                            borderRadius: '10px',
                                            overflow: 'hidden',
                                            border: '1px solid var(--border-color)',
                                            marginBottom: '1.25rem',
                                            background: '#f8fafc',
                                        }}
                                    >
                                        <iframe
                                            title="Google Drive Document Preview"
                                            src={urls.previewUrl}
                                            style={{ width: '100%', height: '380px', border: 'none', display: 'block' }}
                                            allow="autoplay"
                                        />
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="preview-placeholder" style={{ minHeight: '220px' }}>
                                <HardDrive size={56} style={{ opacity: 0.2 }} />
                                <p>Paste a Google Drive, Docs, Slides, or Sheets URL above to preview and convert to PDF</p>
                            </div>
                        )}

                        <AuthDownloadWrapper>
                            <button
                                className="action-btn"
                                onClick={handleConvert}
                                disabled={isConverting || !urls}
                            >
                                {isConverting ? (
                                    <>
                                        <Loader2 className="animate-spin" size={20} /> Preparing PDF Export...
                                    </>
                                ) : (
                                    <>
                                        <Download size={20} /> Convert to PDF
                                    </>
                                )}
                            </button>
                        </AuthDownloadWrapper>

                        {converted && urls && (
                            <div
                                style={{
                                    marginTop: '1rem',
                                    background: '#f0fdf4',
                                    border: '1px solid #bbf7d0',
                                    color: '#166534',
                                    padding: '0.9rem 1rem',
                                    borderRadius: '10px',
                                }}
                            >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, marginBottom: '0.4rem' }}>
                                    <CheckCircle2 size={18} />
                                    <span>PDF Export Triggered!</span>
                                </div>
                                <p style={{ fontSize: '0.85rem', margin: '0 0 0.65rem 0' }}>
                                    If your browser blocked the download tab, use the direct export link below:
                                </p>
                                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                                    <a
                                        href={urls.exportUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        style={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '0.35rem',
                                            padding: '0.45rem 0.85rem',
                                            borderRadius: '8px',
                                            background: '#166534',
                                            color: '#fff',
                                            textDecoration: 'none',
                                            fontSize: '0.84rem',
                                            fontWeight: 600,
                                        }}
                                    >
                                        <ExternalLink size={14} /> Open Direct PDF Download
                                    </a>
                                    <a
                                        href={urls.viewUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        style={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '0.35rem',
                                            padding: '0.45rem 0.85rem',
                                            borderRadius: '8px',
                                            border: '1px solid #86efac',
                                            background: '#fff',
                                            color: '#166534',
                                            textDecoration: 'none',
                                            fontSize: '0.84rem',
                                            fontWeight: 600,
                                        }}
                                    >
                                        <ExternalLink size={14} /> Open in Google Drive
                                    </a>
                                    <button
                                        type="button"
                                        onClick={handleCopyExportUrl}
                                        style={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '0.35rem',
                                            padding: '0.45rem 0.85rem',
                                            borderRadius: '8px',
                                            border: '1px solid #86efac',
                                            background: '#fff',
                                            color: '#166534',
                                            cursor: 'pointer',
                                            fontSize: '0.84rem',
                                            fontWeight: 600,
                                        }}
                                    >
                                        {copiedLink ? <Check size={14} /> : <Copy size={14} />}
                                        {copiedLink ? 'Copied Export URL' : 'Copy Export URL'}
                                    </button>
                                </div>
                                <p style={{ fontSize: '0.78rem', margin: '0.7rem 0 0 0', color: '#15803d', lineHeight: 1.45 }}>
                                    <strong>Permission error?</strong> If Google says <em>&ldquo;Only the owner and editors can download this file&rdquo;</em>, the file owner has disabled downloads for viewers in Google Drive. Try switching your Google Account in Export Settings or ask the owner to enable viewer downloads.
                                </p>
                            </div>
                        )}
                    </div>
                </section>

                <aside className="glass-card">
                    <div className="aside-header">
                        <Settings size={20} />
                        <h3>Export Settings</h3>
                    </div>

                    <div className="controls-group">
                        <div className="control-item">
                            <label>Detected Source</label>
                            <div
                                style={{
                                    padding: '0.7rem 0.85rem',
                                    borderRadius: '8px',
                                    border: '1px solid var(--border-color)',
                                    background: 'var(--bg-white)',
                                    fontSize: '0.88rem',
                                    fontWeight: 600,
                                    color: activeMeta ? activeMeta.color : 'var(--text-muted)',
                                }}
                            >
                                {activeMeta ? activeMeta.label : 'Waiting for Google Drive link...'}
                            </div>
                        </div>

                        {parsed?.type === 'sheets' ? (
                            <>
                                <div className="control-item">
                                    <label>Paper Size</label>
                                    <div className="toggle-group">
                                        {['A4', 'letter', 'legal'].map((sz) => (
                                            <button
                                                key={sz}
                                                type="button"
                                                className={`toggle-btn ${paperSize === sz ? 'active' : ''}`}
                                                onClick={() => setPaperSize(sz)}
                                            >
                                                {sz.toUpperCase()}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="control-item">
                                    <label>Orientation</label>
                                    <div className="toggle-group">
                                        <button
                                            type="button"
                                            className={`toggle-btn ${orientation === 'portrait' ? 'active' : ''}`}
                                            onClick={() => setOrientation('portrait')}
                                        >
                                            Portrait
                                        </button>
                                        <button
                                            type="button"
                                            className={`toggle-btn ${orientation === 'landscape' ? 'active' : ''}`}
                                            onClick={() => setOrientation('landscape')}
                                        >
                                            Landscape
                                        </button>
                                    </div>
                                </div>

                                <div className="control-item" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', margin: 0 }}>
                                        <input
                                            type="checkbox"
                                            checked={fitToWidth}
                                            onChange={(e) => setFitToWidth(e.target.checked)}
                                        />
                                        <span>Fit columns to page width</span>
                                    </label>
                                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', margin: 0 }}>
                                        <input
                                            type="checkbox"
                                            checked={showGridlines}
                                            onChange={(e) => setShowGridlines(e.target.checked)}
                                        />
                                        <span>Show spreadsheet gridlines</span>
                                    </label>
                                </div>
                            </>
                        ) : (
                            <div className="control-item">
                                <label>Output Format</label>
                                <div
                                    style={{
                                        padding: '0.75rem',
                                        borderRadius: '8px',
                                        border: '1px solid var(--border-color)',
                                        background: 'var(--bg-white)',
                                        fontSize: '0.84rem',
                                        color: 'var(--text-muted)',
                                        lineHeight: 1.5,
                                    }}
                                >
                                    Native Vector PDF (.pdf) — preserves selectable text, fonts, links, and slide layouts directly from Google Workspace.
                                </div>
                            </div>
                        )}

                        <div className="control-item">
                            <label htmlFor="gdrive-authuser">Google Account (if multiple signed in)</label>
                            <select
                                id="gdrive-authuser"
                                value={authUser}
                                onChange={(e) => setAuthUser(e.target.value)}
                                style={{
                                    width: '100%',
                                    padding: '0.6rem 0.75rem',
                                    borderRadius: '8px',
                                    border: '1px solid var(--border-color)',
                                    background: 'var(--bg-white)',
                                    color: 'var(--text-main)',
                                    fontSize: '0.85rem',
                                }}
                            >
                                <option value="">Default Browser Account</option>
                                <option value="0">Account 1 (authuser=0)</option>
                                <option value="1">Account 2 (authuser=1)</option>
                                <option value="2">Account 3 (authuser=2)</option>
                            </select>
                        </div>
                    </div>
                </aside>
            </main>

            <MarketingSection toolId="gdrive2pdf" />
        </div>
    );
};

export default GoogleDriveToPdfTool;
