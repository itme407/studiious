import {
    PDFDocument,
    PDFName,
    PDFNumber,
    PDFRawStream,
    PDFArray,
    rgb,
    StandardFonts,
    degrees
} from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';
import pako from 'pako';

// --- STREAM TOKENIZER & DECODING UTILITIES ---

/** Tokenizes a PDF content stream without hanging on malformed inputs. */
export const tokenizeStream = (s) => {
    const tokens = [];
    let i = 0;
    const len = s.length;
    while (i < len) {
        const start = i;
        const ch = s[i];
        if (ch <= ' ' || ch === '\x00') {
            while (i < len && (s[i] <= ' ' || s[i] === '\x00')) i++;
            tokens.push({ type: 'ws', raw: s.slice(start, i) });
        } else if (ch === '%') {
            while (i < len && s[i] !== '\r' && s[i] !== '\n') i++;
            tokens.push({ type: 'comment', raw: s.slice(start, i) });
        } else if (ch === '(') {
            let depth = 0;
            while (i < len) {
                if (s[i] === '\\') { i += 2; continue; }
                if (s[i] === '(') depth++;
                else if (s[i] === ')') depth--;
                i++;
                if (depth === 0) break;
            }
            tokens.push({ type: 'str', raw: s.slice(start, i) });
        } else if (ch === '<' && s[i + 1] === '<') {
            i += 2;
            tokens.push({ type: 'dict_open', raw: '<<' });
        } else if (ch === '>' && s[i + 1] === '>') {
            i += 2;
            tokens.push({ type: 'dict_close', raw: '>>' });
        } else if (ch === '<') {
            while (i < len && s[i] !== '>') i++;
            if (i < len) i++;
            tokens.push({ type: 'hex', raw: s.slice(start, i) });
        } else if (ch === '[') {
            i++;
            tokens.push({ type: 'arr_open', raw: '[' });
        } else if (ch === ']') {
            i++;
            tokens.push({ type: 'arr_close', raw: ']' });
        } else if (ch === '/') {
            i++;
            while (i < len && !/[\x00\t\n\x0c\r ()\[\]{}<>\/%]/.test(s[i])) i++;
            tokens.push({ type: 'name', raw: s.slice(start, i) });
        } else {
            while (i < len && !/[\x00\t\n\x0c\r ()\[\]{}<>\/%]/.test(s[i])) i++;
            const tokRaw = s.slice(start, i);
            if (tokRaw === 'BI') {
                let scan = i;
                while (scan < len) {
                    if (
                        s[scan] === 'I' &&
                        s[scan + 1] === 'D' &&
                        (scan === 0 || /[\x00\t\n\x0c\r ]/.test(s[scan - 1])) &&
                        /[\x00\t\n\x0c\r ]/.test(s[scan + 2] || '')
                    ) {
                        scan += 3;
                        while (scan < len) {
                            if (
                                /[\x00\t\n\x0c\r ]/.test(s[scan]) &&
                                s[scan + 1] === 'E' &&
                                s[scan + 2] === 'I' &&
                                (scan + 3 >= len || /[\x00\t\n\x0c\r ]/.test(s[scan + 3]))
                            ) {
                                scan += 3;
                                break;
                            }
                            scan++;
                        }
                        break;
                    }
                    scan++;
                }
                i = scan;
                tokens.push({ type: 'inline_img', raw: s.slice(start, i) });
            } else {
                tokens.push({ type: 'tok', raw: tokRaw });
            }
        }
        if (i === start) i++;
    }
    return tokens;
};

const hexToUnicodeStr = (hex) => {
    const clean = hex.replace(/\s/g, '');
    if (clean.length >= 4 && clean.length % 4 === 0) {
        let out = '';
        for (let i = 0; i < clean.length; i += 4) {
            const cp = parseInt(clean.substr(i, 4), 16);
            if (cp > 0) out += String.fromCharCode(cp);
        }
        return out;
    }
    const cp = parseInt(clean, 16);
    return cp > 0 ? String.fromCharCode(cp) : '';
};

/** Parses a PDF ToUnicode CMap stream into a glyph-code -> Unicode lookup table. */
export const parseToUnicodeCMap = (cmapText) => {
    const map = new Map();
    let codeBytes = 2;

    const csMatch = cmapText.match(/begincodespacerange([\s\S]*?)endcodespacerange/);
    if (csMatch) {
        const firstHex = csMatch[1].match(/<([0-9A-Fa-f]+)>/);
        if (firstHex) codeBytes = Math.max(1, Math.floor(firstHex[1].length / 2));
    }

    const bfcharBlocks = cmapText.matchAll(/beginbfchar([\s\S]*?)endbfchar/g);
    for (const block of bfcharBlocks) {
        const pairs = block[1].matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g);
        for (const m of pairs) {
            if (m[1].length === 2) codeBytes = 1;
            else if (m[1].length === 4) codeBytes = 2;
            map.set(parseInt(m[1], 16), hexToUnicodeStr(m[2]));
        }
    }

    const bfrangeBlocks = cmapText.matchAll(/beginbfrange([\s\S]*?)endbfrange/g);
    for (const block of bfrangeBlocks) {
        let body = block[1];
        body = body.replace(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*\[([^\]]+)\]/g, (_, sHex, eHex, arrBody) => {
            if (sHex.length === 2) codeBytes = 1;
            else if (sHex.length === 4) codeBytes = 2;
            const start = parseInt(sHex, 16);
            const end = parseInt(eHex, 16);
            const items = Array.from(arrBody.matchAll(/<([0-9A-Fa-f]+)>/g));
            for (let idx = 0; idx < items.length && start + idx <= end; idx++) {
                map.set(start + idx, hexToUnicodeStr(items[idx][1]));
            }
            return '';
        });
        const rngMatches = body.matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g);
        for (const m of rngMatches) {
            if (m[1].length === 2) codeBytes = 1;
            else if (m[1].length === 4) codeBytes = 2;
            const start = parseInt(m[1], 16);
            const end = parseInt(m[2], 16);
            const base = parseInt(m[3], 16);
            for (let c = start; c <= end; c++) {
                map.set(c, String.fromCodePoint(base + (c - start)));
            }
        }
    }

    return { map, codeBytes };
};

/** Decodes a PDF literal string, hex string, or TJ array using an optional ToUnicode map. */
export const decodePdfToken = (rawToken, toUnicode = null) => {
    if (!rawToken) return '';
    const raw = rawToken.trim();
    if (raw.startsWith('<') && raw.endsWith('>')) {
        const hex = raw.slice(1, -1).replace(/\s/g, '');
        let s = '';
        if (toUnicode && toUnicode.map.size > 0) {
            const step = toUnicode.codeBytes * 2;
            for (let k = 0; k < hex.length; k += step) {
                const code = parseInt(hex.substr(k, step) || '0', 16);
                if (toUnicode.map.has(code)) {
                    s += toUnicode.map.get(code);
                } else if (code > 0 && code < 0x10000) {
                    s += String.fromCharCode(code);
                }
            }
            return s;
        }
        if (hex.length >= 4 && hex.length % 4 === 0 && /^(00[0-9A-Fa-f]{2})+$/.test(hex)) {
            for (let k = 0; k < hex.length; k += 4) {
                const byteVal = parseInt(hex.substr(k + 2, 2), 16);
                if (byteVal > 0) s += String.fromCharCode(byteVal);
            }
            return s;
        }
        for (let k = 0; k < hex.length; k += 2) {
            const byteVal = parseInt(hex.substr(k, 2) || '0', 16);
            if (byteVal > 0) s += String.fromCharCode(byteVal);
        }
        return s;
    }
    if (raw.startsWith('(') && raw.endsWith(')')) {
        const inner = raw.slice(1, -1);
        let s = '', k = 0;
        while (k < inner.length) {
            if (inner[k] === '\\') {
                k++;
                const esc = { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', '(': '(', ')': ')', '\\': '\\' };
                if (esc[inner[k]] !== undefined) {
                    s += esc[inner[k]];
                    k++;
                } else if (/[0-7]/.test(inner[k])) {
                    let oct = inner[k++];
                    if (/[0-7]/.test(inner[k])) oct += inner[k++];
                    if (/[0-7]/.test(inner[k])) oct += inner[k++];
                    s += String.fromCharCode(parseInt(oct, 8));
                } else {
                    s += inner[k++];
                }
            } else {
                s += inner[k++];
            }
        }
        const cleaned = s.replace(/\0/g, '');
        if (toUnicode && toUnicode.map.size > 0 && toUnicode.codeBytes === 1) {
            let mapped = '';
            for (let i = 0; i < cleaned.length; i++) {
                const code = cleaned.charCodeAt(i);
                mapped += toUnicode.map.has(code) ? toUnicode.map.get(code) : cleaned[i];
            }
            return mapped;
        }
        return cleaned;
    }
    if (raw.startsWith('[') && raw.endsWith(']')) {
        const inner = raw.slice(1, -1);
        let s = '', k = 0;
        while (k < inner.length) {
            while (k < inner.length && /[\s]/.test(inner[k])) k++;
            if (k >= inner.length) break;
            if (inner[k] === '(') {
                let d = 0, start = k;
                while (k < inner.length) {
                    if (inner[k] === '\\') { k += 2; continue; }
                    if (inner[k] === '(') d++;
                    if (inner[k] === ')') d--;
                    k++;
                    if (d === 0) break;
                }
                s += decodePdfToken(inner.slice(start, k), toUnicode);
            } else if (inner[k] === '<') {
                let start = k;
                while (k < inner.length && inner[k] !== '>') k++;
                k++;
                s += decodePdfToken(inner.slice(start, k), toUnicode);
            } else {
                while (k < inner.length && !/[\s\[\]<>()\/%]/.test(inner[k])) k++;
            }
        }
        return s;
    }
    return '';
};

export const defaultWatermarkRegex = /\b(vtugo|vtudeveloper|vtusync|vtu|confidential|draft|sample|do not copy|studied smart|thanks to|watermark|copyright|preview)\b/i;

/** Checks if a decoded string matches known watermark keywords, domains, or user targets. */
export const isWatermarkMatch = (decodedText, targetKeywords = []) => {
    if (!decodedText) return false;
    const clean = decodedText.toLowerCase().trim();
    if (clean.length < 3) return false;

    if (defaultWatermarkRegex.test(clean)) return true;
    if (/\b[a-z0-9_-]{3,}\.(in|com|org|net|edu)\b/i.test(clean)) return true;

    const alphaOnly = clean.replace(/[^a-z0-9]/g, '');
    if (alphaOnly.length >= 4 && defaultWatermarkRegex.test(alphaOnly)) return true;

    const compactClean = clean.replace(/\s+/g, '');

    for (const target of targetKeywords) {
        if (!target) continue;
        const normTarget = target.toLowerCase().trim();
        if (normTarget.length < 3) continue;

        if (clean.includes(normTarget)) return true;
        if (clean.length >= 4 && normTarget === clean) return true;

        const compactTarget = normTarget.replace(/\s+/g, '');
        if (compactTarget.length >= 5 && compactClean.includes(compactTarget)) return true;
    }

    return false;
};

/** Decompresses a PDFRawStream with FlateDecode and raw fallbacks. */
export const decompressStream = (stream) => {
    try {
        const decoded = decodePDFRawStream(stream).decode();
        return new TextDecoder('latin1').decode(decoded);
    } catch {
        try {
            const inflated = pako.inflate(stream.contents);
            return new TextDecoder('latin1').decode(inflated);
        } catch {
            return new TextDecoder('latin1').decode(stream.contents);
        }
    }
};

/** Recompresses a content stream preserving exact Latin-1 byte values. */
export const compressAndSetStream = (stream, newText, pdfDoc) => {
    const enc = new Uint8Array(newText.length);
    for (let i = 0; i < newText.length; i++) {
        enc[i] = newText.charCodeAt(i) & 0xff;
    }
    const newStream = pdfDoc.context.flateStream(enc);
    stream.contents = newStream.contents;
    stream.dict.set(PDFName.of('Length'), PDFNumber.of(newStream.contents.length));
    stream.dict.set(PDFName.of('Filter'), PDFName.of('FlateDecode'));
};

export const multiplyMatrix = (m1, m2) => [
    m1[0] * m2[0] + m1[1] * m2[2],
    m1[0] * m2[1] + m1[1] * m2[3],
    m1[2] * m2[0] + m1[3] * m2[2],
    m1[2] * m2[1] + m1[3] * m2[3],
    m1[4] * m2[0] + m1[5] * m2[2] + m2[4],
    m1[4] * m2[1] + m1[5] * m2[3] + m2[5],
];

export const transformPoint = (m, x, y) => [
    m[0] * x + m[2] * y + m[4],
    m[1] * x + m[3] * y + m[5],
];

export const isMatrixAngled = (m) => {
    if (!m || m.length < 6) return false;
    const [a, b, c, d] = m;
    const len1 = Math.hypot(a, b);
    const len2 = Math.hypot(c, d);
    if (len1 < 1e-6 || len2 < 1e-6) return false;
    const sin1 = Math.abs(b) / len1;
    const sin2 = Math.abs(c) / len2;
    const angleDeg = Math.abs(Math.atan2(b, a) * 180 / Math.PI);
    return angleDeg >= 12 && angleDeg <= 168 && sin1 > 0.2 && sin2 > 0.2;
};

const isLightGrayColor = (op, nums) => {
    if (!nums || nums.length === 0) return false;
    if ((op === 'g' || op === 'G') && nums.length >= 1) {
        return nums[0] >= 0.55 && nums[0] <= 0.97;
    }
    if ((op === 'rg' || op === 'RG') && nums.length >= 3) {
        const [r, g, b] = nums;
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        if (min > 0.98 && max > 0.98) return false;
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        return (min >= 0.55 && max <= 0.97 && (max - min) < 0.08) || (lum >= 0.74 && min >= 0.55);
    }
    if ((op === 'k' || op === 'K') && nums.length >= 4) {
        const [c, m, y, k] = nums;
        const sum = c + m + y + k;
        if (sum < 0.02) return false;
        return (c < 0.08 && m < 0.08 && y < 0.08 && k >= 0.04 && k <= 0.45) || (c <= 0.45 && m <= 0.45 && y <= 0.45 && k <= 0.35 && sum <= 0.65);
    }
    if (op === 'sc' || op === 'SC' || op === 'scn' || op === 'SCN') {
        if (nums.length === 1) return nums[0] >= 0.55 && nums[0] <= 0.97;
        if (nums.length === 3) {
            const [r, g, b] = nums;
            const max = Math.max(r, g, b);
            const min = Math.min(r, g, b);
            if (min > 0.98 && max > 0.98) return false;
            const lum = 0.299 * r + 0.587 * g + 0.114 * b;
            return (min >= 0.55 && max <= 0.97 && (max - min) < 0.08) || (lum >= 0.74 && min >= 0.55);
        }
        if (nums.length === 4) {
            const [c, m, y, k] = nums;
            const sum = c + m + y + k;
            if (sum < 0.02) return false;
            return (c < 0.08 && m < 0.08 && y < 0.08 && k >= 0.04 && k <= 0.45) || (c <= 0.45 && m <= 0.45 && y <= 0.45 && k <= 0.35 && sum <= 0.65);
        }
    }
    return false;
};

const pointInBoxes = (px, py, pageWidth, pageHeight, boxes) => {
    if (!pageWidth || !pageHeight) return false;
    for (const box of boxes) {
        const bX0 = box.x * pageWidth;
        const bX1 = (box.x + box.w) * pageWidth;
        const bY0 = pageHeight - (box.y + box.h) * pageHeight;
        const bY1 = pageHeight - box.y * pageHeight;
        if (px >= bX0 && px <= bX1 && py >= bY0 && py <= bY1) return true;
    }
    return false;
};

const pathOverlapsBoxes = (points, matrix, pageWidth, pageHeight, boxes) => {
    if (!points.length || !pageWidth || !pageHeight) return false;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (let i = 0; i < points.length; i += 2) {
        const [tx, ty] = transformPoint(matrix, points[i], points[i + 1]);
        if (tx < minX) minX = tx;
        if (tx > maxX) maxX = tx;
        if (ty < minY) minY = ty;
        if (ty > maxY) maxY = ty;
    }
    for (const box of boxes) {
        const bX0 = box.x * pageWidth;
        const bX1 = (box.x + box.w) * pageWidth;
        const bY0 = pageHeight - (box.y + box.h) * pageHeight;
        const bY1 = pageHeight - box.y * pageHeight;
        if (maxX >= bX0 && minX <= bX1 && maxY >= bY0 && minY <= bY1) return true;
    }
    return false;
};

export const getPreviousNumbers = (tokens, curIdx, count) => {
    const nums = [];
    let p = curIdx - 1;
    while (p >= 0 && nums.length < count) {
        if (tokens[p].type === 'tok' && !isNaN(parseFloat(tokens[p].raw))) {
            nums.unshift(parseFloat(tokens[p].raw));
        } else if (tokens[p].type !== 'ws') {
            break;
        }
        p--;
    }
    return nums;
};

const getObjSig = (pdfDoc, ref) => {
    const obj = pdfDoc.context.lookup(ref);
    if (!(obj instanceof PDFRawStream)) return null;
    const subtype = obj.dict.get(PDFName.of('Subtype'));
    const len = obj.contents ? obj.contents.length : 0;
    if (subtype === PDFName.of('Image')) {
        const w = obj.dict.get(PDFName.of('Width'));
        const h = obj.dict.get(PDFName.of('Height'));
        return `img:${w instanceof PDFNumber ? w.asNumber() : 0}x${h instanceof PDFNumber ? h.asNumber() : 0}:${len}`;
    }
    if (subtype === PDFName.of('Form')) {
        const bbox = obj.dict.get(PDFName.of('BBox'));
        return `form:${bbox ? bbox.toString() : ''}:${len}`;
    }
    return null;
};

/** Deep-scans a PDF for transparent ExtGStates, repeating XObjects, and text watermarks. */
export const scanPdfWatermarks = async (pdfFile, proxy) => {
    const arrayBuffer = await pdfFile.arrayBuffer();
    const pdfDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
    const pages = pdfDoc.getPages();

    const transparentGS = new Set();
    const objectUsage = new Map();
    const nameUsage = new Map();
    const sigUsage = new Map();
    let totalAnnotations = 0;

    const inspectResources = (resObj) => {
        if (!resObj || typeof resObj.get !== 'function') return;

        const egRef = resObj.get(PDFName.of('ExtGState'));
        if (egRef) {
            const egDict = pdfDoc.context.lookup(egRef);
            if (egDict && typeof egDict.entries === 'function') {
                for (const [k, v] of egDict.entries()) {
                    const dict = pdfDoc.context.lookup(v);
                    if (dict && typeof dict.get === 'function') {
                        const ca = dict.get(PDFName.of('ca'));
                        const CA = dict.get(PDFName.of('CA'));
                        const caVal = ca instanceof PDFNumber ? ca.asNumber() : null;
                        const CAVal = CA instanceof PDFNumber ? CA.asNumber() : null;
                        if ((caVal !== null && caVal < 0.90) || (CAVal !== null && CAVal < 0.90)) {
                            const nameStr = k instanceof PDFName ? k.decodeText() : k.toString();
                            transparentGS.add(nameStr);
                        }
                    }
                }
            }
        }

        const xobjRef = resObj.get(PDFName.of('XObject'));
        if (xobjRef) {
            const xobjDict = pdfDoc.context.lookup(xobjRef);
            if (xobjDict && typeof xobjDict.entries === 'function') {
                for (const [name, ref] of xobjDict.entries()) {
                    const refStr = ref.toString();
                    const nameStr = name instanceof PDFName ? name.decodeText() : name.toString();
                    if (!objectUsage.has(refStr)) {
                        objectUsage.set(refStr, { name: nameStr, count: 0, type: 'XObject' });
                    }
                    objectUsage.get(refStr).count++;

                    if (!nameUsage.has(nameStr)) {
                        nameUsage.set(nameStr, { count: 0, refs: new Set() });
                    }
                    const nRec = nameUsage.get(nameStr);
                    nRec.count++;
                    nRec.refs.add(refStr);

                    const sig = getObjSig(pdfDoc, ref);
                    if (sig) {
                        if (!sigUsage.has(sig)) {
                            sigUsage.set(sig, { name: nameStr, count: 0, refs: new Set() });
                        }
                        const sRec = sigUsage.get(sig);
                        sRec.count++;
                        sRec.refs.add(refStr);
                    }
                }
            }
        }
    };

    for (let i = 0; i < pages.length; i++) {
        const page = pages[i];
        const annots = pdfDoc.context.lookup(page.node.get(PDFName.of('Annots')));
        if (annots instanceof PDFArray) totalAnnotations += annots.size();

        const resRef = page.node.get(PDFName.of('Resources'));
        if (!resRef) continue;
        inspectResources(pdfDoc.context.lookup(resRef));
    }

    for (const [, obj] of pdfDoc.context.enumerateIndirectObjects()) {
        if (obj instanceof PDFRawStream && obj.dict.get(PDFName.of('Subtype')) === PDFName.of('Form')) {
            const resRef = obj.dict.get(PDFName.of('Resources'));
            if (resRef) inspectResources(pdfDoc.context.lookup(resRef));
        }
    }

    const textUsage = new Map();
    const samplePages = new Set();
    for (let i = 1; i <= Math.min(proxy.numPages, 5); i++) samplePages.add(i);
    for (let i = Math.max(1, Math.floor(proxy.numPages / 2) - 2); i <= Math.min(proxy.numPages, Math.floor(proxy.numPages / 2) + 2); i++) samplePages.add(i);
    for (let i = Math.max(1, proxy.numPages - 3); i <= proxy.numPages; i++) samplePages.add(i);

    for (const pNum of samplePages) {
        try {
            const page = await proxy.getPage(pNum);
            const content = await page.getTextContent();
            const pageStrings = new Set();
            let angledBuffer = '';
            let lineBuffer = '';
            let lastLineY = null;
            let lastLineRight = null;

            for (const item of content.items) {
                const rawStr = item.str || '';
                const s = rawStr.trim();
                const isTrulyAngled = isMatrixAngled(item.transform);
                const x = item.transform ? item.transform[4] : 0;
                const y = item.transform ? item.transform[5] : 0;
                const w = item.width || 0;

                if (!isTrulyAngled && s.length > 0) {
                    const sameLine = lastLineY !== null && Math.abs(y - lastLineY) < 2.5;
                    const closeX = lastLineRight !== null && Math.abs(x - lastLineRight) < 25;
                    if (sameLine && closeX) {
                        lineBuffer += (lineBuffer.endsWith(' ') || rawStr.startsWith(' ') ? '' : ' ') + s;
                    } else {
                        if (lineBuffer.trim().length >= 3) {
                            pageStrings.add(`${lineBuffer.trim()}|@|straight`);
                        }
                        lineBuffer = s;
                    }
                    lastLineY = y;
                    lastLineRight = x + w;
                }

                if (isTrulyAngled && s.length > 0 && s.length < 3) {
                    angledBuffer += s;
                } else {
                    if (angledBuffer.length >= 3) {
                        pageStrings.add(`${angledBuffer}|@|angled`);
                    }
                    angledBuffer = '';
                }
                if (s.length >= 3) {
                    pageStrings.add(`${s}|@|${isTrulyAngled ? 'angled' : 'straight'}`);
                }
            }
            if (lineBuffer.trim().length >= 3) {
                pageStrings.add(`${lineBuffer.trim()}|@|straight`);
            }
            if (angledBuffer.length >= 3) {
                pageStrings.add(`${angledBuffer}|@|angled`);
            }

            for (const entry of pageStrings) {
                const [text, angleStatus] = entry.split('|@|');
                if (!textUsage.has(text)) {
                    textUsage.set(text, { count: 0, isAngled: angleStatus === 'angled' });
                }
                const rec = textUsage.get(text);
                rec.count++;
                if (angleStatus === 'angled') rec.isAngled = true;
            }
        } catch (e) {
            console.warn('Text sampling error on page', pNum, e);
        }
    }

    const detectedText = Array.from(textUsage.entries())
        .filter(([text, data]) => data.count > 1 || isWatermarkMatch(text) || data.isAngled)
        .map(([text, data]) => ({
            text,
            count: data.count,
            confidence: data.count / samplePages.size,
            isAngled: data.isAngled
        }))
        .filter(item => isWatermarkMatch(item.text) || item.isAngled || item.confidence >= 0.7)
        .sort((a, b) => b.count - a.count);

    const potentialObjectsMap = new Map();
    for (const [ref, data] of objectUsage.entries()) {
        if (data.count > 1 || (pages.length === 1 && data.count === 1) || /wm|watermark|draft|stamp/i.test(data.name)) {
            potentialObjectsMap.set(ref, { id: ref, name: data.name, count: data.count, type: data.type });
        }
    }
    for (const [nameStr, nRec] of nameUsage.entries()) {
        if (nRec.count > 1 && nRec.refs.size > 1) {
            const key = `name:${nameStr}`;
            potentialObjectsMap.set(key, { id: key, name: nameStr, count: nRec.count, type: 'XObject' });
        }
    }
    for (const [sig, sRec] of sigUsage.entries()) {
        if (sRec.count > 1 && sRec.refs.size > 1) {
            const key = `sig:${sig}`;
            potentialObjectsMap.set(key, { id: key, name: `${sRec.name} (repeating)`, count: sRec.count, type: 'XObject', sig });
        }
    }
    const detectedObjects = Array.from(potentialObjectsMap.values());

    const autoSelectedObj = new Set();
    const autoSelectedTxt = new Set();

    detectedObjects.forEach(obj => {
        if (obj.count / pages.length > 0.6 || /wm|watermark|bg|draft|copy/i.test(obj.name)) {
            autoSelectedObj.add(obj.id);
        }
    });

    const domainStems = new Set();
    detectedText.forEach(t => {
        const domainMatch = t.text.toLowerCase().match(/\b(?:www\.)?([a-z0-9_-]{4,})\.(?:in|com|org|net|edu)\b/i);
        if (domainMatch && domainMatch[1]) {
            domainStems.add(domainMatch[1].replace(/[^a-z0-9]/g, ''));
        }
    });

    detectedText.forEach(t => {
        const compact = t.text.toLowerCase().replace(/[^a-z0-9]/g, '');
        const matchesBrandStem = t.confidence >= 0.7 && Array.from(domainStems).some(stem => compact.includes(stem));
        if (isWatermarkMatch(t.text) || t.isAngled || matchesBrandStem) {
            autoSelectedTxt.add(t.text);
        }
    });

    return {
        detectedTransparentGS: Array.from(transparentGS),
        detectedText,
        detectedObjects,
        hasAnnotations: totalAnnotations > 0,
        autoSelectedObj,
        autoSelectedTxt
    };
};

/** Strips detected/selected watermarks from a pdf-lib PDFDocument in place. */
export const applyWatermarkRemovalToDoc = async (pdfDoc, options) => {
    const {
        detectedTransparentGS = [],
        detectedObjects = [],
        selectedObjects = new Set(),
        selectedText = new Set(),
        targetText = '',
        customBoxes = [],
        removeAngledText = true,
        removeTransparentLayers = true,
        removeLightGrayWatermarks = true,
        removeMarkedContent = true,
        removeAnnots = true
    } = options;

    const pages = pdfDoc.getPages();

    // 1. Gather all transparent ExtGStates
    const transparentGS = new Set(detectedTransparentGS);
    const collectTransparentGS = (resObj) => {
        if (!resObj || typeof resObj.get !== 'function') return;
        const egRef = resObj.get(PDFName.of('ExtGState'));
        if (!egRef) return;
        const egDict = pdfDoc.context.lookup(egRef);
        if (!egDict || typeof egDict.entries !== 'function') return;
        for (const [k, v] of egDict.entries()) {
            const dict = pdfDoc.context.lookup(v);
            if (dict && typeof dict.get === 'function') {
                const ca = dict.get(PDFName.of('ca'));
                const CA = dict.get(PDFName.of('CA'));
                const caVal = ca instanceof PDFNumber ? ca.asNumber() : null;
                const CAVal = CA instanceof PDFNumber ? CA.asNumber() : null;
                if ((caVal !== null && caVal < 0.90) || (CAVal !== null && CAVal < 0.90)) {
                    const nameStr = k instanceof PDFName ? k.decodeText() : k.toString();
                    transparentGS.add(nameStr);
                }
            }
        }
    };
    for (const page of pages) {
        const resRef = page.node.get(PDFName.of('Resources'));
        if (resRef) collectTransparentGS(pdfDoc.context.lookup(resRef));
    }
    for (const [, obj] of pdfDoc.context.enumerateIndirectObjects()) {
        if (obj instanceof PDFRawStream && obj.dict.get(PDFName.of('Subtype')) === PDFName.of('Form')) {
            const resRef = obj.dict.get(PDFName.of('Resources'));
            if (resRef) collectTransparentGS(pdfDoc.context.lookup(resRef));
        }
    }

    // 2. Identify XObjects to remove
    const selectedObjectNames = new Set();
    const selectedObjectSigs = new Set();
    for (const obj of detectedObjects) {
        if (selectedObjects.has(obj.id)) {
            selectedObjectNames.add(obj.name);
            if (obj.sig) selectedObjectSigs.add(obj.sig);
        }
    }
    for (const id of selectedObjects) {
        if (typeof id === 'string' && id.startsWith('sig:')) {
            selectedObjectSigs.add(id.slice(4));
        }
    }

    const xDoNamesToRemove = new Set();
    const stripXObjectsFromRes = (resObj) => {
        if (!resObj || typeof resObj.get !== 'function') return;
        const xobjRef = resObj.get(PDFName.of('XObject'));
        if (!xobjRef) return;
        const xobjDict = pdfDoc.context.lookup(xobjRef);
        if (!xobjDict || typeof xobjDict.entries !== 'function') return;

        const toDelete = [];
        for (const [name, ref] of xobjDict.entries()) {
            const refStr = ref.toString();
            const nameStr = name instanceof PDFName ? name.decodeText() : name.toString();
            const sig = selectedObjectSigs.size > 0 ? getObjSig(pdfDoc, ref) : null;
            if (
                selectedObjects.has(refStr) ||
                selectedObjects.has(nameStr) ||
                selectedObjects.has(`name:${nameStr}`) ||
                selectedObjectNames.has(nameStr) ||
                (sig && selectedObjectSigs.has(sig)) ||
                /wm|watermark|draft|copy|stamp/i.test(nameStr)
            ) {
                xDoNamesToRemove.add(nameStr);
                toDelete.push(name);
            }
        }
        for (const name of toDelete) xobjDict.delete(name);
    };
    for (const page of pages) {
        const resRef = page.node.get(PDFName.of('Resources'));
        if (resRef) stripXObjectsFromRes(pdfDoc.context.lookup(resRef));
    }
    for (const [, obj] of pdfDoc.context.enumerateIndirectObjects()) {
        if (obj instanceof PDFRawStream && obj.dict.get(PDFName.of('Subtype')) === PDFName.of('Form')) {
            const resRef = obj.dict.get(PDFName.of('Resources'));
            if (resRef) stripXObjectsFromRes(pdfDoc.context.lookup(resRef));
        }
    }

    // 3. Remove Metadata & Annotations
    const catalog = pdfDoc.catalog;
    if (catalog.has(PDFName.of('OCProperties'))) catalog.delete(PDFName.of('OCProperties'));
    if (catalog.has(PDFName.of('PieceInfo'))) catalog.delete(PDFName.of('PieceInfo'));

    if (removeAnnots) {
        for (const page of pages) page.node.delete(PDFName.of('Annots'));
    }

    // 4. Target texts & Font ToUnicode CMap Builder
    const targetKeywords = Array.from(selectedText);
    if (targetText.trim()) {
        targetText.split(/[,;\n]+/).forEach(part => {
            const t = part.trim();
            if (t) targetKeywords.push(t);
        });
    }

    const buildFontMap = (resObj) => {
        const fontMap = new Map();
        if (!resObj || typeof resObj.get !== 'function') return fontMap;
        const fontDictRef = resObj.get(PDFName.of('Font'));
        if (!fontDictRef) return fontMap;
        const fontDict = pdfDoc.context.lookup(fontDictRef);
        if (!fontDict || typeof fontDict.entries !== 'function') return fontMap;
        for (const [fName, fRef] of fontDict.entries()) {
            const fontObj = pdfDoc.context.lookup(fRef);
            if (!fontObj || typeof fontObj.get !== 'function') continue;
            const toUniRef = fontObj.get(PDFName.of('ToUnicode'));
            if (toUniRef) {
                const toUniStream = pdfDoc.context.lookup(toUniRef);
                if (toUniStream instanceof PDFRawStream) {
                    try {
                        const cmapText = decompressStream(toUniStream);
                        const parsed = parseToUnicodeCMap(cmapText);
                        if (parsed.map.size > 0) {
                            const nameStr = fName instanceof PDFName ? fName.decodeText() : fName.toString().replace(/^\//, '');
                            fontMap.set(nameStr, parsed);
                        }
                    } catch (e) {
                        console.warn('ToUnicode parse skip', e);
                    }
                }
            }
        }
        return fontMap;
    };

    const processStream = (stream, pageIndex, pageWidth, pageHeight, isFormXObject = false, fontMap = new Map()) => {
        try {
            const rawContent = decompressStream(stream);
            const tokens = tokenizeStream(rawContent);
            let modified = false;

            const stateStack = [];
            let curState = {
                isTransparent: false,
                isCtmAngled: false,
                isTmAngled: false,
                fillIsLightGray: false,
                strokeIsLightGray: false,
                inText: false,
                markedStack: [],
                font: null,
                leading: 0,
                matrix: [1, 0, 0, 1, 0, 0],
                textMatrix: [1, 0, 0, 1, 0, 0]
            };

            let pathPoints = [];
            let hasCurves = false;
            let isRectOnly = false;
            let pathSegCount = 0;
            let btTextBuffer = [];

            const resetPath = () => {
                pathPoints = [];
                hasCurves = false;
                isRectOnly = false;
                pathSegCount = 0;
            };

            const isInMarkedWatermark = () => curState.markedStack.some(Boolean);
            const isCurrentlyAngled = () =>
                curState.isCtmAngled ||
                curState.isTmAngled ||
                isMatrixAngled(multiplyMatrix(curState.textMatrix, curState.matrix));

            const relevantBoxes = !isFormXObject
                ? customBoxes.filter(b => b.applyToAll || b.page === (pageIndex + 1))
                : [];

            for (let idx = 0; idx < tokens.length; idx++) {
                const t = tokens[idx];
                if (t.type === 'inline_img') {
                    const inBox = relevantBoxes.length > 0 &&
                        pathOverlapsBoxes([0, 0, 1, 0, 0, 1, 1, 1], curState.matrix, pageWidth, pageHeight, relevantBoxes);
                    if ((removeTransparentLayers && curState.isTransparent) ||
                        (removeAngledText && curState.isCtmAngled) ||
                        (removeMarkedContent && isInMarkedWatermark()) ||
                        inBox) {
                        tokens[idx].raw = '';
                        modified = true;
                    }
                } else if (t.type === 'tok') {
                    if (t.raw === 'q') {
                        stateStack.push({
                            ...curState,
                            matrix: [...curState.matrix],
                            textMatrix: [...curState.textMatrix],
                            markedStack: [...curState.markedStack]
                        });
                    } else if (t.raw === 'Q') {
                        if (stateStack.length > 0) curState = stateStack.pop();
                    } else if (t.raw === 'gs') {
                        let p = idx - 1;
                        while (p >= 0 && tokens[p].type === 'ws') p--;
                        if (p >= 0 && (tokens[p].type === 'name' || tokens[p].raw.startsWith('/'))) {
                            const gsName = tokens[p].raw.replace(/^\//, '');
                            curState.isTransparent = transparentGS.has(gsName);
                        }
                    } else if (t.raw === 'cm') {
                        const nums = getPreviousNumbers(tokens, idx, 6);
                        if (nums.length === 6) {
                            curState.matrix = multiplyMatrix(nums, curState.matrix);
                            curState.isCtmAngled = isMatrixAngled(curState.matrix);
                        }
                    } else if (['g', 'rg', 'k', 'sc', 'scn'].includes(t.raw)) {
                        const count = (t.raw === 'g') ? 1 : (t.raw === 'rg') ? 3 : 4;
                        const nums = getPreviousNumbers(tokens, idx, count);
                        curState.fillIsLightGray = isLightGrayColor(t.raw, nums);
                    } else if (['G', 'RG', 'K', 'SC', 'SCN'].includes(t.raw)) {
                        const count = (t.raw === 'G') ? 1 : (t.raw === 'RG') ? 3 : 4;
                        const nums = getPreviousNumbers(tokens, idx, count);
                        curState.strokeIsLightGray = isLightGrayColor(t.raw, nums);
                    } else if (t.raw === 'BT') {
                        curState.inText = true;
                        curState.textMatrix = [1, 0, 0, 1, 0, 0];
                        curState.isTmAngled = false;
                        btTextBuffer = [];
                    } else if (t.raw === 'ET') {
                        if (btTextBuffer.length > 1) {
                            let compactStr = '';
                            const charOwner = [];
                            btTextBuffer.forEach((entry, eIdx) => {
                                const part = entry.str.toLowerCase().replace(/\s+/g, '');
                                for (let c = 0; c < part.length; c++) {
                                    compactStr += part[c];
                                    charOwner.push(eIdx);
                                }
                            });

                            const matchedEntries = new Set();
                            const markSpan = (startIdx, endIdx) => {
                                for (let pos = startIdx; pos < endIdx; pos++) {
                                    if (charOwner[pos] !== undefined) matchedEntries.add(charOwner[pos]);
                                }
                            };

                            const domainRe = /[a-z0-9_-]{3,}\.(?:in|com|org|net|edu)/gi;
                            for (const m of compactStr.matchAll(domainRe)) {
                                markSpan(m.index, m.index + m[0].length);
                            }
                            const defRe = /(?:vtugo|vtudeveloper|vtusync|confidential|draft|sample|donotcopy|studiedsmart|thanksto|watermark|copyright|preview)/gi;
                            for (const m of compactStr.matchAll(defRe)) {
                                markSpan(m.index, m.index + m[0].length);
                            }
                            for (const kw of targetKeywords) {
                                const ck = (kw || '').toLowerCase().replace(/\s+/g, '');
                                if (ck.length < 3) continue;
                                let from = 0;
                                while (true) {
                                    const hit = compactStr.indexOf(ck, from);
                                    if (hit === -1) break;
                                    markSpan(hit, hit + ck.length);
                                    from = hit + ck.length;
                                }
                            }

                            if (matchedEntries.size > 0) {
                                for (const eIdx of matchedEntries) {
                                    const entry = btTextBuffer[eIdx];
                                    if (entry.op === 'TJ') {
                                        for (let k = entry.startIdx + 1; k < entry.endIdx; k++) {
                                            tokens[k].raw = '';
                                        }
                                    } else {
                                        tokens[entry.startIdx].raw = '()';
                                    }
                                }
                                modified = true;
                            }
                        }
                        curState.inText = false;
                        curState.isTmAngled = false;
                        btTextBuffer = [];
                    } else if (t.raw === 'Tf') {
                        let p = idx - 1;
                        while (p >= 0 && (tokens[p].type === 'ws' || !isNaN(tokens[p].raw))) p--;
                        if (p >= 0 && tokens[p].raw.startsWith('/')) {
                            curState.font = tokens[p].raw.replace(/^\//, '');
                        }
                    } else if (t.raw === 'TL') {
                        const nums = getPreviousNumbers(tokens, idx, 1);
                        if (nums.length === 1) curState.leading = nums[0];
                    } else if (t.raw === 'T*') {
                        curState.textMatrix = multiplyMatrix([1, 0, 0, 1, 0, -(curState.leading || 0)], curState.textMatrix);
                    } else if (t.raw === 'Td' || t.raw === 'TD') {
                        const nums = getPreviousNumbers(tokens, idx, 2);
                        if (nums.length === 2) {
                            if (t.raw === 'TD') curState.leading = -nums[1];
                            curState.textMatrix = multiplyMatrix([1, 0, 0, 1, nums[0], nums[1]], curState.textMatrix);
                        }
                    } else if (t.raw === 'Tm') {
                        const nums = getPreviousNumbers(tokens, idx, 6);
                        if (nums.length === 6) {
                            curState.textMatrix = nums;
                            curState.isTmAngled = isMatrixAngled(nums);
                        }
                    } else if (t.raw === 'BMC') {
                        let p = idx - 1;
                        while (p >= 0 && tokens[p].type === 'ws') p--;
                        const isWm = p >= 0 && /^\/Watermark/i.test(tokens[p].raw);
                        curState.markedStack.push(isWm);
                    } else if (t.raw === 'BDC') {
                        let p = idx - 1;
                        while (p >= 0 && tokens[p].type === 'ws') p--;
                        let dictHasWm = false;
                        if (p >= 0 && tokens[p].type === 'dict_close') {
                            let depth = 1;
                            p--;
                            while (p >= 0 && depth > 0) {
                                if (tokens[p].type === 'dict_close') depth++;
                                else if (tokens[p].type === 'dict_open') depth--;
                                else if (/^\/Watermark$/i.test(tokens[p].raw)) dictHasWm = true;
                                p--;
                            }
                            while (p >= 0 && tokens[p].type === 'ws') p--;
                        }
                        const tagIsWm = p >= 0 && /^\/Watermark/i.test(tokens[p].raw);
                        const tagIsArtifactWm = p >= 0 && /^\/Artifact/i.test(tokens[p].raw) && dictHasWm;
                        curState.markedStack.push(tagIsWm || tagIsArtifactWm || dictHasWm);
                    } else if (t.raw === 'EMC') {
                        if (curState.markedStack.length > 0) curState.markedStack.pop();
                    } else if (t.raw === 'm' || t.raw === 'l') {
                        const nums = getPreviousNumbers(tokens, idx, 2);
                        if (nums.length === 2) pathPoints.push(nums[0], nums[1]);
                        isRectOnly = false;
                        pathSegCount++;
                    } else if (t.raw === 'c') {
                        const nums = getPreviousNumbers(tokens, idx, 6);
                        if (nums.length === 6) pathPoints.push(...nums);
                        hasCurves = true;
                        isRectOnly = false;
                        pathSegCount++;
                    } else if (t.raw === 'v' || t.raw === 'y') {
                        const nums = getPreviousNumbers(tokens, idx, 4);
                        if (nums.length === 4) pathPoints.push(...nums);
                        hasCurves = true;
                        isRectOnly = false;
                        pathSegCount++;
                    } else if (t.raw === 're') {
                        const nums = getPreviousNumbers(tokens, idx, 4);
                        if (nums.length === 4) {
                            pathPoints.push(nums[0], nums[1], nums[0] + nums[2], nums[1] + nums[3]);
                        }
                        isRectOnly = (pathSegCount === 0);
                        pathSegCount++;
                    } else if (t.raw === 'h') {
                        pathSegCount++;
                    } else if (['f', 'F', 'f*', 'B', 'B*', 'b', 'b*', 'S', 's'].includes(t.raw)) {
                        const isFillOp = ['f', 'F', 'f*', 'B', 'B*', 'b', 'b*'].includes(t.raw);
                        const isVectorWatermark =
                            (removeMarkedContent && isInMarkedWatermark()) ||
                            (removeTransparentLayers && curState.isTransparent) ||
                            (removeAngledText && curState.isCtmAngled && !isRectOnly) ||
                            (removeLightGrayWatermarks && isFillOp && curState.fillIsLightGray && !isRectOnly && (hasCurves || pathSegCount >= 4)) ||
                            (relevantBoxes.length > 0 && pathOverlapsBoxes(pathPoints, curState.matrix, pageWidth, pageHeight, relevantBoxes));

                        if (isVectorWatermark) {
                            tokens[idx].raw = 'n';
                            modified = true;
                        }
                        resetPath();
                    } else if (t.raw === 'n') {
                        resetPath();
                    } else if (t.raw === 'Do') {
                        let p = idx - 1;
                        while (p >= 0 && tokens[p].type === 'ws') p--;
                        if (p >= 0 && (tokens[p].type === 'name' || tokens[p].raw.startsWith('/'))) {
                            const xName = tokens[p].raw.replace(/^\//, '');
                            const inBox = relevantBoxes.length > 0 &&
                                pathOverlapsBoxes([0, 0, 1, 0, 0, 1, 1, 1], curState.matrix, pageWidth, pageHeight, relevantBoxes);
                            if (xDoNamesToRemove.has(xName) ||
                                (removeTransparentLayers && curState.isTransparent) ||
                                (removeAngledText && curState.isCtmAngled) ||
                                (removeMarkedContent && isInMarkedWatermark()) ||
                                inBox) {
                                tokens[p].raw = '';
                                tokens[idx].raw = '';
                                modified = true;
                            }
                        }
                    } else if (['Tj', 'TJ', "'", '"'].includes(t.raw)) {
                        let isTarget = false;

                        let p = idx - 1;
                        while (p >= 0 && tokens[p].type === 'ws') p--;

                        let argStart = p;
                        const argEnd = p;
                        let rawArg = p >= 0 ? tokens[p].raw : '';

                        if (t.raw === 'TJ' && p >= 0 && tokens[p].type === 'arr_close') {
                            let arrDepth = 1;
                            let q = p - 1;
                            while (q >= 0 && arrDepth > 0) {
                                if (tokens[q].type === 'arr_close') arrDepth++;
                                else if (tokens[q].type === 'arr_open') arrDepth--;
                                q--;
                            }
                            argStart = q + 1;
                            rawArg = tokens.slice(argStart, argEnd + 1).map(tk => tk.raw).join('');
                        }

                        const activeToUnicode = curState.font ? fontMap.get(curState.font) || null : null;
                        const decodedStr = decodePdfToken(rawArg, activeToUnicode);

                        if (removeAngledText && isCurrentlyAngled()) isTarget = true;
                        if (removeTransparentLayers && curState.isTransparent) isTarget = true;
                        if (removeMarkedContent && isInMarkedWatermark()) isTarget = true;
                        if (removeLightGrayWatermarks && curState.fillIsLightGray) isTarget = true;
                        if (isWatermarkMatch(decodedStr, targetKeywords)) isTarget = true;

                        if (relevantBoxes.length > 0 && pageWidth && pageHeight) {
                            const combined = multiplyMatrix(curState.textMatrix, curState.matrix);
                            if (pointInBoxes(combined[4], combined[5], pageWidth, pageHeight, relevantBoxes)) {
                                isTarget = true;
                            }
                        }

                        if (isTarget) {
                            if (argStart >= 0 && argEnd >= argStart) {
                                if (t.raw === 'TJ' && tokens[argStart].type === 'arr_open' && tokens[argEnd].type === 'arr_close') {
                                    for (let k = argStart + 1; k < argEnd; k++) {
                                        tokens[k].raw = '';
                                    }
                                } else {
                                    tokens[argEnd].raw = '()';
                                }
                                modified = true;
                            }
                        } else if (argStart >= 0 && argEnd >= argStart && curState.inText) {
                            btTextBuffer.push({ startIdx: argStart, endIdx: argEnd, op: t.raw, str: decodedStr });
                        }
                    }
                }
            }

            if (modified) {
                compressAndSetStream(stream, tokens.map(tk => tk.raw).join(''), pdfDoc);
            }
        } catch (err) {
            console.warn('Stream scrub issue', err);
        }
    };

    const globalFontMap = new Map();
    for (let pIdx = 0; pIdx < pages.length; pIdx++) {
        const page = pages[pIdx];
        const { width, height } = page.getSize();
        const resRef = page.node.get(PDFName.of('Resources'));
        const fontMap = resRef ? buildFontMap(pdfDoc.context.lookup(resRef)) : new Map();
        for (const [k, v] of fontMap.entries()) {
            if (!globalFontMap.has(k)) globalFontMap.set(k, v);
        }
        const contentsRef = page.node.get(PDFName.of('Contents'));
        if (!contentsRef) continue;

        const resolvedContents = pdfDoc.context.lookup(contentsRef);
        const streamRefs = resolvedContents instanceof PDFArray ? resolvedContents.asArray() : [contentsRef];

        for (const sRef of streamRefs) {
            const stream = pdfDoc.context.lookup(sRef);
            if (stream instanceof PDFRawStream) {
                processStream(stream, pIdx, width, height, false, fontMap);
            }
        }
    }

    for (const [, obj] of pdfDoc.context.enumerateIndirectObjects()) {
        if (obj instanceof PDFRawStream && obj.dict.get(PDFName.of('Subtype')) === PDFName.of('Form')) {
            const resRef = obj.dict.get(PDFName.of('Resources'));
            const localFontMap = resRef ? buildFontMap(pdfDoc.context.lookup(resRef)) : new Map();
            const mergedFontMap = new Map([...globalFontMap, ...localFontMap]);
            processStream(obj, 0, 1000, 1000, true, mergedFontMap);
        }
    }
};

/** Applies OpenCV / patch inpainting on customBoxes over a rendered PDFDocument. */
export const applyInpaintBoxesToDoc = async (pdfDoc, customBoxes) => {
    const inpaintPdfDoc = await PDFDocument.create();
    const tempBytes = await pdfDoc.save();
    const tempProxy = await pdfjsLib.getDocument({ data: tempBytes }).promise;

    for (let i = 1; i <= tempProxy.numPages; i++) {
        const page = await tempProxy.getPage(i);
        const viewport = page.getViewport({ scale: 2.0 });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext('2d');
        await page.render({ canvasContext: ctx, viewport }).promise;

        const pageBoxes = customBoxes.filter(b => b.applyToAll || b.page === i);
        if (pageBoxes.length > 0) {
            if (window.cv && window.cv.inpaint) {
                const src = window.cv.imread(canvas);
                const mask = new window.cv.Mat.zeros(src.rows, src.cols, window.cv.CV_8U);
                pageBoxes.forEach(b => {
                    const rx = Math.floor(b.x * src.cols);
                    const ry = Math.floor(b.y * src.rows);
                    const rw = Math.ceil(b.w * src.cols);
                    const rh = Math.ceil(b.h * src.rows);
                    window.cv.rectangle(mask, new window.cv.Point(rx, ry), new window.cv.Point(rx + rw, ry + rh), new window.cv.Scalar(255), -1);
                });
                window.cv.inpaint(src, mask, src, 3, window.cv.INPAINT_TELEA);
                window.cv.imshow(canvas, src);
                src.delete();
                mask.delete();
            } else {
                pageBoxes.forEach(b => {
                    const rx = Math.floor(b.x * canvas.width);
                    const ry = Math.floor(b.y * canvas.height);
                    const rw = Math.ceil(b.w * canvas.width);
                    const rh = Math.ceil(b.h * canvas.height);
                    ctx.fillStyle = '#ffffff';
                    ctx.fillRect(rx, ry, rw, rh);
                });
            }
        }

        const imgJpg = canvas.toDataURL('image/jpeg', 0.92);
        const embeddedImg = await inpaintPdfDoc.embedJpg(imgJpg);
        const newPage = inpaintPdfDoc.addPage([viewport.width / 2.0, viewport.height / 2.0]);
        newPage.drawImage(embeddedImg, { x: 0, y: 0, width: viewport.width / 2.0, height: viewport.height / 2.0 });
    }
    return inpaintPdfDoc;
};

/** Parses 1-indexed page range strings like "1-5, 8, 11-13" into 0-indexed page numbers. */
export const parsePageRange = (rangeStr, totalPages) => {
    if (!rangeStr || rangeStr.trim() === '') {
        return Array.from({ length: totalPages }, (_, i) => i);
    }

    const pages = new Set();
    rangeStr.split(',').forEach(part => {
        const trimmed = part.trim();
        if (trimmed.includes('-')) {
            const [startStr, endStr] = trimmed.split('-');
            const start = parseInt(startStr?.trim(), 10);
            const end = parseInt(endStr?.trim(), 10);
            if (!isNaN(start) && !isNaN(end)) {
                for (let i = Math.min(start, end); i <= Math.max(start, end); i++) {
                    if (i >= 1 && i <= totalPages) pages.add(i - 1);
                }
            }
        } else {
            const num = parseInt(trimmed, 10);
            if (!isNaN(num) && num >= 1 && num <= totalPages) {
                pages.add(num - 1);
            }
        }
    });

    return Array.from(pages).sort((a, b) => a - b);
};

const hexToRgb = (hex) => {
    const r = parseInt(hex.slice(1, 3), 16) / 255;
    const g = parseInt(hex.slice(3, 5), 16) / 255;
    const b = parseInt(hex.slice(5, 7), 16) / 255;
    return rgb(r, g, b);
};

/** Stamps a new text or image watermark onto target pages of a PDFDocument. */
export const applyNewWatermarkToDoc = async (pdfDoc, config) => {
    const {
        type = 'text',
        text = 'CONFIDENTIAL',
        imageBytes = null,
        position = 'diagonal',
        opacity = 0.35,
        fontSize = 50,
        color = '#6366f1',
        rotation = 45,
        pageRange = '',
        targetIndicesOverride = null
    } = config;

    const parsedRotation = parseFloat(rotation);
    const angle = Number.isFinite(parsedRotation) ? parsedRotation : 0;
    const rad = (angle * Math.PI) / 180;

    const allPages = pdfDoc.getPages();
    const targetIndices = targetIndicesOverride || parsePageRange(pageRange, allPages.length);
    if (targetIndices.length === 0) {
        throw new Error('No valid pages selected for watermark.');
    }

    const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    let watermarkImage = null;
    if (type === 'image' && imageBytes) {
        try {
            watermarkImage = await pdfDoc.embedPng(imageBytes);
        } catch {
            watermarkImage = await pdfDoc.embedJpg(imageBytes);
        }
    }

    for (const index of targetIndices) {
        const page = allPages[index];
        if (!page) continue;
        const { width, height } = page.getSize();

        if (type === 'text' && text.trim()) {
            const sizeVal = parseFloat(fontSize);
            const textWidth = font.widthOfTextAtSize(text, sizeVal);
            const textHeight = sizeVal;

            let x = 0, y = 0;
            if (position === 'center' || position === 'diagonal') {
                const cx = width / 2;
                const cy = height / 2;
                x = cx - (textWidth / 2) * Math.cos(rad) + (textHeight / 3) * Math.sin(rad);
                y = cy - (textWidth / 2) * Math.sin(rad) - (textHeight / 3) * Math.cos(rad);
            } else if (position === 'top-left') {
                x = 50;
                y = height - textHeight - 50;
            } else if (position === 'top-right') {
                x = width - textWidth - 50;
                y = height - textHeight - 50;
            } else if (position === 'bottom-left') {
                x = 50;
                y = 50;
            } else if (position === 'bottom-right') {
                x = width - textWidth - 50;
                y = 50;
            }

            page.drawText(text, {
                x,
                y,
                size: sizeVal,
                font,
                color: hexToRgb(color),
                opacity: parseFloat(opacity),
                rotate: degrees(angle)
            });
        } else if (type === 'image' && watermarkImage) {
            const imgDims = watermarkImage.scale(parseFloat(fontSize) / 100);
            let x = 0, y = 0;
            if (position === 'center' || position === 'diagonal') {
                const cx = width / 2;
                const cy = height / 2;
                x = cx - (imgDims.width / 2) * Math.cos(rad) + (imgDims.height / 2) * Math.sin(rad);
                y = cy - (imgDims.width / 2) * Math.sin(rad) - (imgDims.height / 2) * Math.cos(rad);
            } else if (position === 'top-left') {
                x = 50;
                y = height - imgDims.height - 50;
            } else if (position === 'top-right') {
                x = width - imgDims.width - 50;
                y = height - imgDims.height - 50;
            } else if (position === 'bottom-left') {
                x = 50;
                y = 50;
            } else if (position === 'bottom-right') {
                x = width - imgDims.width - 50;
                y = 50;
            }
            page.drawImage(watermarkImage, {
                x,
                y,
                width: imgDims.width,
                height: imgDims.height,
                opacity: parseFloat(opacity),
                rotate: degrees(angle)
            });
        }
    }
};
