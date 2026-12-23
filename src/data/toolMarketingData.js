import { 
    Shield, 
    Zap, 
    Smartphone, 
    Layers, 
    Crop, 
    FileText, 
    Type, 
    Lock, 
    Scissors, 
    RotateCcw, 
    Trash2, 
    Image as ImageIcon,
    Merge,
    Split,
    Layout,
    ArrowDownToLine,
    Hash,
    PenTool,
    Sparkles,
    Shapes,
    EyeOff
} from 'lucide-react';

export const toolMarketingData = {
    'watermark': {
        title: "Add PDF Watermark Online — Custom Text & Image",
        description: "No downloads needed. Add text or image watermarks to your PDF — customize content, position, angle, opacity, and size. Protect copyrights or mark document status. Completely free (the output watermark is yours to define).",
        features: [
            { icon: Type, title: "Dual watermark types", text: "Custom text (with color & bold options) or uploaded image" },
            { icon: Layout, title: "Highly customizable", text: "10 position modes (full-page tiled or 3×3 grid anchor points), angles 0°/45°/90°/180°/270°, opacity and size adjustable" },
            { icon: FileText, title: "Flexible application", text: "Apply to all pages or specify page ranges (e.g. 1-5, 8, 11-13)" },
            { icon: Layers, title: "One-click post-watermark workflows", text: "Combine with compression, merging, or format conversion — no re-uploading needed" }
        ],
        details: [
            {
                title: "Text & Image Dual Watermarks",
                text: "Enter custom text (with color and bold styling options) as a watermark, or upload a logo/image file (max 5 MB). Both modes meet different branding and protection needs.",
                icon: Type
            },
            {
                title: "10 Position Modes & Parameter Fine-Tuning",
                text: "Position 1 covers the entire page with tiled watermarks. Positions 2–10 place the watermark at any of 9 anchor points in a 3×3 grid. Angle supports 0°/45°/90°/180°/270° rotation; opacity and size freely adjustable.",
                icon: Layout
            }
        ],
        steps: [
            { title: "Upload Your PDF", text: "Click \"Choose Files\" or drag and drop your PDF into the secure workspace." },
            { title: "Design Your Watermark", text: "Choose text or image watermark. Enter content or upload an image, then adjust position, angle, opacity, and size." },
            { title: "Download Your Watermarked PDF", text: "Preview the result, then the system completes processing in seconds — download your PDF with custom watermarks." }
        ],
        faqs: [
            { question: "What watermark types are supported?", answer: "We support both text watermarks (fully customizable) and image watermarks (transparent PNGs, JPEGs, etc.)." },
            { question: "Can I adjust position and angle?", answer: "Yes, you can choose from 9 grid positions, a tiled background option, and customize the rotation angle and opacity." },
            { question: "Can I add watermarks to only some pages?", answer: "Absolutely. Our tool allows you to specify whether the watermark should appear on all pages or a specific range." },
            { question: "What are the free plan limits?", answer: "Our tool is completely free with no hidden charges or watermarks added by us. We support files up to 50MB." },
            { question: "Is watermarking safe?", answer: "Your files are processed locally in your browser and never leave your device. Your data privacy is our priority." }
        ],
        deepDive: {
            heading: "When and How to Watermark PDFs Effectively",
            paragraphs: [
                "Watermarking is one of the simplest ways to establish ownership, signal document status (such as DRAFT, CONFIDENTIAL, or VOID), and deter unauthorized redistribution. Unlike adding a sticky note or annotation—which any viewer can delete—SealPDF embeds your text or transparent PNG logo directly into the page content stream.",
                "For contracts and pitch decks, a diagonal 45-degree text watermark at 15%–25% opacity keeps body text legible while remaining visible on screenshots and printouts. For photography portfolios or architectural drawings, a tiled pattern or corner logo watermark prevents clean cropping without obscuring fine detail."
            ],
            tips: [
                "Use a transparent PNG logo when branding invoices or certificates so the background doesn't cover underlying text.",
                "Apply watermarks only to specific page ranges if your cover page or appendix needs to stay clean.",
                "Combine watermarking with password permissions if you also want to discourage casual editing."
            ],
            relatedGuide: { path: "/guides/document-watermark-protection", label: "Document Watermark Protection Guide" }
        }
    },
    'compress': {
        title: "Compress PDF Online — Reduce File Size without Quality Loss",
        description: "Optimise your PDF documents for email or web use. Shrink large PDFs while maintaining high visual quality. Secure, fast, and completely free to use without any software installation.",
        features: [
            { icon: Zap, title: "Optimized Compression", text: "Advanced algorithms to reduce size while preserving resolution" },
            { icon: Shield, title: "Secure Processing", text: "Files are processed securely and deleted automatically" },
            { icon: Smartphone, title: "Works Everywhere", text: "Compress PDFs on Windows, Mac, Linux, Android, and iOS browsers" },
            { icon: Layers, title: "Batch Processing", text: "Handle multiple documents at once with our efficient tool" }
        ],
        details: [
            {
                title: "Maximum Quality, Minimum Size",
                text: "Balance fidelity and file size. Our tool selectively compresses images and removes redundant metadata to give you the smallest file possible.",
                icon: Zap
            },
            {
                title: "Privacy First",
                text: "We value your data. All files are encrypted during transit and permanently removed from our servers within an hour of processing.",
                icon: Shield
            }
        ],
        steps: [
            { title: "Select PDF Files", text: "Choose the large PDF documents you want to compress from your device." },
            { title: "Choose Level", text: "Select your preferred compression level: extreme, recommended, or low compression." },
            { title: "Download Result", text: "Wait a few seconds for the compression to finish and download your optimized PDF." }
        ],
        faqs: [
            { question: "Will my PDF lose quality?", answer: "We use smart compression that targets images and metadata. Text and vector graphics remain sharp." },
            { question: "Is there a file size limit?", answer: "We support files up to 100MB for compression. For larger files, consider splitting them first." },
            { question: "Can I compress multiple files?", answer: "Yes, you can upload and compress multiple PDFs simultaneously to save time." }
        ],
        deepDive: {
            heading: "How PDF Compression Reduces File Size Without Ruining Text",
            paragraphs: [
                "Most oversized PDFs are bloated not by text, which takes only kilobytes, but by uncompressed raster images, embedded font subsets, and redundant object streams. SealPDF targets those heavy assets by downsampling high-DPI images and re-encoding streams while keeping vector text and line art crisp.",
                "Whether you are trying to meet a 2 MB government or visa portal upload cap, send a portfolio over email, or speed up web downloads, choosing the right compression tier lets you balance visual sharpness against target file size."
            ],
            tips: [
                "Use Recommended compression for everyday business reports and resumes with embedded photos.",
                "Choose Extreme compression for scanned multi-page packets where small file size matters more than print-grade photography.",
                "If a PDF is still too large after compression, consider splitting out unnecessary appendices first."
            ],
            relatedGuide: { path: "/guides/compress-pdf-without-losing-quality", label: "How to Compress PDFs Without Losing Quality" }
        }
    },
    'merge': {
        title: "Merge PDF Files Online — Combine Documents in Seconds",
        description: "Combine multiple PDF files into a single document effortlessly. Reorder pages, remove unnecessary parts, and create a professional combined file for free. No installation required.",
        features: [
            { icon: Merge, title: "Simple Drag-and-Drop", text: "Easily arrange your files in the exact order you want them merged" },
            { icon: Layout, title: "Visual Reordering", text: "See thumbnail previews of your files to ensure the perfect sequence" },
            { icon: Shield, title: "100% Private", text: "Your files are protected with SSL encryption and never stored permanently" },
            { icon: Smartphone, title: "Device Independent", text: "Merge PDFs on your phone, tablet, or desktop with ease" }
        ],
        details: [
            {
                title: "Effortless Document Management",
                text: "Stop juggling dozens of files. Merge reports, invoices, and certificates into one unified PDF document ready for sharing.",
                icon: Merge
            },
            {
                title: "Flexible Ordering",
                text: "Upload your files and just drag them into place. You can even add more files after the initial upload.",
                icon: Layout
            }
        ],
        steps: [
            { title: "Upload PDFs", text: "Select all the PDF files you want to combine into one." },
            { title: "Arrange Order", text: "Drag and drop the files to set the correct sequence for your new document." },
            { title: "Merge & Save", text: "Click the merge button and download your newly created single PDF file." }
        ],
        faqs: [
            { question: "How many files can I merge at once?", answer: "You can merge up to 25 files in a single operation for free." },
            { question: "Can I merge protected PDFs?", answer: "You'll need to unlock password-protected PDFs before they can be merged." },
            { question: "Does merging change the content?", answer: "No, the content of your original pages remains exactly the same; they are just combined." }
        ],
        deepDive: {
            heading: "Combining Multiple PDFs Into One Clean Document",
            paragraphs: [
                "Merging PDFs is essential when assembling job applications (resume + cover letter + certificates), monthly accounting packets, or multi-chapter project deliverables. Instead of sending five separate attachments that recipients can lose or open out of order, you deliver a single, sequential document.",
                "SealPDF preserves original fonts, vector graphics, hyperlinks, and page dimensions as it joins files in your browser. You can drag and drop files into the exact sequence you need before generating the unified PDF."
            ],
            tips: [
                "Check page orientation before merging—if one scanned attachment is sideways, rotate it first so the final packet reads smoothly.",
                "Add page numbers after merging if you are combining chapters from different sources.",
                "Keep filenames clear before uploading so you can verify the document order at a glance."
            ],
            relatedGuide: { path: "/guides/merge-and-organize-multi-page-pdfs", label: "Best Practices for Merging & Organizing PDFs" }
        }
    },
    'splitter': {
        title: "Split PDF Online — Extract Pages into Separate Files",
        description: "Break a large PDF into smaller parts. Extract specific page ranges or save every page as an individual PDF. Fast, secure, and preserves original document quality.",
        features: [
            { icon: Split, title: "Various Split Modes", text: "Extract unique ranges, fixed intervals, or split every page" },
            { icon: Scissors, title: "Precise Extraction", text: "Select exactly the pages you need with our intuitive page selector" },
            { icon: Zap, title: "Lightning Fast", text: "High-speed processing ensures your files are ready in an instant" },
            { icon: Shield, title: "Secure & Anonymous", text: "No accounts needed. Your files are yours alone and deleted after use" }
        ],
        details: [
            {
                title: "Extract What Matters",
                text: "Don't send whole books when you only need a chapter. Select ranges (like 1-5, 10-12) and get exactly what you need.",
                icon: Scissors
            },
            {
                title: "Every Page Counts",
                text: "Need each page as a separate file? Use our 'Split all pages' feature to automate the process in one click.",
                icon: Split
            }
        ],
        steps: [
            { title: "Select Document", text: "Upload the PDF file you wish to split into multiple sections." },
            { title: "Set Split Rules", text: "Define the page ranges or individual pages you want to extract." },
            { title: "Download Parts", text: "Process and download your split files as a convenient ZIP archive or individual files." }
        ],
        faqs: [
            { question: "Can I split a PDF into specific ranges?", answer: "Yes, you can define multiple ranges like '1-4' and '7-10' simultaneously." },
            { question: "Will my split files have the same quality?", answer: "Yes, splitting is a structural change; the actual page content is never re-rendered or degraded." },
            { question: "Is there a limit on pages?", answer: "Our tool can handle PDFs with hundreds of pages without any issues." }
        ],
        deepDive: {
            heading: "Splitting Large PDFs by Page Ranges or Individual Pages",
            paragraphs: [
                "Large exported reports, scanned books, and combined invoice bundles often need to be broken into smaller, shareable parts. Splitting lets you separate a 100-page PDF into individual chapters, isolate specific invoices for clients, or reduce a file to fit email attachment limits.",
                "Because SealPDF splits documents locally in your browser, you can divide sensitive HR packets, bank statements, or legal discovery files without uploading them to external servers."
            ],
            tips: [
                "Use custom page ranges (e.g., 1-5, 6-12) when dividing a report into logical sections.",
                "Use Extract Pages if you only need a single subset rather than splitting the entire file into multiple outputs.",
                "Verify whether your split pages need renumbering before sharing externally."
            ],
            relatedGuide: { path: "/guides/merge-and-organize-multi-page-pdfs", label: "Best Practices for Merging & Organizing PDFs" }
        }
    },
    'organize': {
        title: "Organize PDF Online — Reorder, Rotate, and Remove Pages",
        description: "Gain total control over your PDF structure. Move pages around, delete unnecessary ones, and fix orientation issues in one powerful visual editor.",
        features: [
            { icon: Layout, title: "Visual Thumbnail Grid", text: "See every page of your PDF at a glance for easy organization" },
            { icon: RotateCcw, title: "Quick Rotation", text: "Fix upside-down or sideways pages with a single click" },
            { icon: Trash2, title: "One-Click Removal", text: "Instantly delete pages you no longer need in your document" },
            { icon: Smartphone, title: "Touch Friendly", text: "Optimized for mobile browsers with easy drag-and-drop support" }
        ],
        details: [
            {
                title: "Full Structural Control",
                text: "Rearrange your document exactly how you want it. It's like having a physical stack of papers that you can shuffle and sort perfectly.",
                icon: Layout
            },
            {
                title: "Clean Up Your Docs",
                text: "Remove blank pages, outdated sections, or irrelevant information before sending your PDF to clients or colleagues.",
                icon: Trash2
            }
        ],
        steps: [
            { title: "Upload PDF", text: "Open the PDF document you want to organize in our visual workspace." },
            { title: "Edit Layout", text: "Drag to reorder, click to rotate, or hit the trash icon to remove specific pages." },
            { title: "Save Changes", text: "Review your new layout and download the perfectly organized PDF file." }
        ],
        faqs: [
            { question: "Can I undo a page deletion?", answer: "As long as you haven't clicked 'Download', you can always reset or adjust your changes." },
            { question: "How many pages can I organize?", answer: "Our visual editor smoothly handles documents up to 200 pages." },
            { question: "Does it work with large files?", answer: "Yes, we optimize thumbnails so you can organize large files without slowing down your browser." }
        ],
        deepDive: {
            heading: "Visual Page Management for Complex Documents",
            paragraphs: [
                "When scanning multi-page contracts or assembling slide decks, pages frequently end up out of order, upside down, or cluttered with blank separator sheets. The Organize PDF workspace gives you a visual thumbnail grid so you can fix everything in one pass.",
                "Instead of running three separate tools—remove pages, rotate pages, and reorder—you can drag thumbnails into position, delete stray pages, and correct orientation before exporting a clean final PDF."
            ],
            tips: [
                "Scan thumbnails for accidental blank back-pages from duplex scanners and delete them in one click.",
                "Group related exhibits or appendices together before applying page numbers.",
                "Double-check landscape charts and tables so readers don't have to tilt their screen."
            ],
            relatedGuide: { path: "/guides/merge-and-organize-multi-page-pdfs", label: "Best Practices for Merging & Organizing PDFs" }
        }
    },
    'extract': {
        title: "Extract PDF Pages — Save Specific Parts as New Files",
        description: "Quickly pick and choose pages from any PDF. Whether it's a single page or a scattered collection, extract them into a brand new, clean PDF document.",
        features: [
            { icon: Scissors, title: "Selective Extraction", text: "Pick individual pages or custom ranges with ease" },
            { icon: FileText, title: "Instant New PDF", text: "Create a fresh document containing only the pages you selected" },
            { icon: Zap, title: "No Latency", text: "Real-time page picking and instantaneous processing" },
            { icon: Lock, title: "Enterprise Security", text: "Professional-grade encryption ensures your data stays safe" }
        ],
        details: [
            {
                title: "Custom Content Creation",
                text: "Curate exactly what you want. Extract key findings from a report or specific slides from a presentation into a compact new file.",
                icon: FileText
            },
            {
                title: "Smart Range Selection",
                text: "Manually click pages or type in ranges. Our smart selector handles complex requests like '1, 3, 5-10, 15'.",
                icon: Scissors
            }
        ],
        steps: [
            { title: "Open PDF", text: "Upload the document from which you need to extract specific pages." },
            { title: "Select Pages", text: "Click on the thumbnails of the pages you want to keep in your new file." },
            { title: "Extract & Download", text: "Click the extract button to create and download your custom PDF." }
        ],
        faqs: [
            { question: "Can I extract pages from multiple PDFs?", answer: "Currently, you extract from one file at a time. To combine parts of different files, use the Merge tool afterward." },
            { question: "What if my PDF is password protected?", answer: "You'll need to provide the password or unlock the file first to view and extract pages." },
            { question: "Is page extraction free?", answer: "Yes, like all our tools, page extraction is 100% free with no limits." }
        ],
        deepDive: {
            heading: "Pulling Exact Pages Without Altering Your Original File",
            paragraphs: [
                "Extracting pages is ideal when you only need a single signature page from a 40-page lease, two relevant charts from an annual report, or a specific receipt from a monthly statement. Your original file remains untouched while a brand-new PDF is built from just the pages you selected.",
                "Unlike printing to PDF—which can rasterize text, bloat file size, or strip selectable fonts—SealPDF copies the original page objects intact so text remains crisp and searchable."
            ],
            tips: [
                "Select non-contiguous pages (such as pages 2, 7, and 14) to build a focused summary packet.",
                "Keep a copy of the full original document archived before distributing extracted excerpts.",
                "If the extracted pages contain confidential headers or account numbers, run Redact PDF before sharing."
            ],
            relatedGuide: { path: "/guides/merge-and-organize-multi-page-pdfs", label: "Best Practices for Merging & Organizing PDFs" }
        }
    },
    'remover': {
        title: "Remove PDF Pages — Clean Up Your Documents Online",
        description: "Strip away unnecessary pages from your PDF files. Eliminate blank pages, unwanted cover sheets, or sensitive information in seconds.",
        features: [
            { icon: Trash2, title: "Visual Deletion", text: "Identify and remove pages using high-quality thumbnail previews" },
            { icon: Zap, title: "Fast Cleanup", text: "Process documents instantly and download the cleaned version" },
            { icon: Smartphone, title: "Web Based", text: "Works straight in your browser—no app or plug-in required" },
            { icon: Shield, title: "Deleted Permanently", text: "Files are wiped from our servers immediately after you finish" }
        ],
        details: [
            {
                title: "Simplify Your PDFs",
                text: "Don't let clutter hide your message. Remove redundant pages and make your documents easier to read and more professional.",
                icon: Trash2
            },
            {
                title: "Batch Removal",
                text: "Select multiple pages at once to delete whole sections of a document with minimal effort.",
                icon: Scissors
            }
        ],
        steps: [
            { title: "Upload File", text: "Choose the PDF file that contains pages you want to delete." },
            { title: "Mark for Removal", text: "Click the 'X' or trash icon on every page you want to get rid of." },
            { title: "Finalize & Save", text: "Process your request and download the updated PDF file without the unwanted pages." }
        ],
        faqs: [
            { question: "Can I delete a range of pages?", answer: "Yes, you can manually select a range of pages to delete them all at once." },
            { question: "Does this affect the remaining pages?", answer: "No, the tool only removes the structural links to the deleted pages; the rest of the document is untouched." },
            { question: "Is there a limit to how many pages I can remove?", answer: "No, you can remove as many pages as you like, as long as at least one page remains in the document." }
        ],
        deepDive: {
            heading: "Cleaning Up Bloat, Blank Scans, and Outdated Pages",
            paragraphs: [
                "Duplex office scanners, exported spreadsheets, and print-to-PDF drivers frequently insert trailing blank pages or irrelevant cover sheets. Removing those unwanted pages makes documents faster to read, smaller to email, and cleaner to print.",
                "SealPDF lets you visually inspect every page thumbnail, mark the pages you want to drop, and export a streamlined PDF in seconds—all locally in your browser."
            ],
            tips: [
                "Check the last two pages of any spreadsheet-to-PDF export for stray overflow columns.",
                "Remove internal cover memos or routing slips before sending a contract to an external client.",
                "If you need to keep only a few pages out of a very large PDF, Extract Pages is often faster than deleting dozens of pages."
            ],
            relatedGuide: { path: "/guides/merge-and-organize-multi-page-pdfs", label: "Best Practices for Merging & Organizing PDFs" }
        }
    },
    'rotate': {
        title: "Rotate PDF Pages — Fix Orientation of Your PDF Documents",
        description: "Fix scans that came out sideways or upside down. Rotate individual pages or the entire document to the correct orientation in clicks.",
        features: [
            { icon: RotateCcw, title: "360° Rotation", text: "Rotate pages 90, 180, or 270 degrees till they look right" },
            { icon: Layout, title: "Individual Page Fix", text: "Only rotate the specific pages that are misaligned" },
            { icon: Zap, title: "Instant Preview", text: "See the changes happening in real-time as you click rotate" },
            { icon: Smartphone, title: "Cross-Platform", text: "Works on desktop, tablet, and mobile with no performance hit" }
        ],
        details: [
            {
                title: "Professional Presentation",
                text: "Ensure your documents are always right-side up. Perfect for certificates, architectural plans, or scanned receipts.",
                icon: RotateCcw
            },
            {
                title: "Bulk Rotation",
                text: "Rotate all pages in a document at once to save time when the entire scan was done in the wrong orientation.",
                icon: Layout
            }
        ],
        steps: [
            { title: "Upload PDF", text: "Select the PDF file that has orientation issues." },
            { title: "Adjust Rotation", text: "Click the rotate icon on individual thumbnails or use the ‘Rotate All’ button." },
            { title: "Download Fixed PDF", text: "Save your corrected document once all pages are perfectly aligned." }
        ],
        faqs: [
            { question: "Can I rotate just one page?", answer: "Yes, every page thumbnail has its own rotation controls for precise editing." },
            { question: "Does rotation lose image quality?", answer: "No, rotation is a metadata change in the PDF structure; image pixels are not re-sampled." },
            { question: "Is it permanent?", answer: "Once you download the file, the new orientation is saved permanently within the PDF." }
        ],
        deepDive: {
            heading: "Fixing Sideways and Upside-Down Scans Permanently",
            paragraphs: [
                "Rotating a page inside a PDF viewer only changes your temporary screen view—the next person who opens the file will still see it sideways. SealPDF writes the updated rotation metadata directly into the PDF page dictionary so the fix sticks across every viewer and printer.",
                "You can rotate all pages at once or target individual pages—perfect for mixed packets where portrait contracts and landscape spreadsheets are combined."
            ],
            tips: [
                "Rotate pages 90° clockwise or counter-clockwise individually when a scanner feeds one sheet sideways.",
                "Fix orientation before running OCR so text recognition reads lines horizontally for much higher accuracy.",
                "Check how mixed portrait/landscape pages look in print preview if you plan to print double-sided."
            ],
            relatedGuide: { path: "/guides/pdf-page-margins-crop-and-print-prep", label: "Preparing PDFs for Print & Digital Reading" }
        }
    },
    'protect': {
        title: "Protect PDF Online — Add Password and Encryption",
        description: "Secure your sensitive documents with industry-standard encryption. Add a strong password to prevent unauthorized viewing or editing.",
        features: [
            { icon: Lock, title: "AES-256 Encryption", text: "Military-grade encryption to keep your data safe from prying eyes" },
            { icon: Shield, title: "User & Owner Passwords", text: "Control who can open, print, or copy content from your PDF" },
            { icon: Zap, title: "Instant Locking", text: "Apply security features in milliseconds without complex software" },
            { icon: Smartphone, title: "Safe Anywhere", text: "Protect your files on the go using any modern web browser" }
        ],
        details: [
            {
                title: "Maximum Data Privacy",
                text: "Add a layer of security to financial statements, legal contracts, or personal records before sharing them over email or cloud storage.",
                icon: Lock
            },
            {
                title: "Simple & Effective",
                text: "No need for expensive Acrobat licenses. Our free tool provides professional-grade security that works with all standard PDF readers.",
                icon: Shield
            }
        ],
        steps: [
            { title: "Select PDF", text: "Upload the document you wish to lock with a password." },
            { title: "Set Password", text: "Type in a strong password and choose your encryption level." },
            { title: "Encrypt & Save", text: "Download your newly protected file. Remember your password—we can't recover it!" }
        ],
        faqs: [
            { question: "How strong is the encryption?", answer: "We use high-bit AES encryption, which is standard for securing digital documents globally." },
            { question: "Does this prevent printing?", answer: "Yes, you can set permissions that restrict printing, copying, and editing." },
            { question: "What happens if I forget my password?", answer: "For security reasons, we do not store your passwords. If you lose it, the file cannot be opened." }
        ],
        deepDive: {
            heading: "Best Practices for Password-Protecting Sensitive PDFs",
            paragraphs: [
                "Sending unencrypted financial statements, tax returns, or HR agreements over email leaves sensitive data exposed if an inbox is compromised or a message is forwarded by mistake. Encrypting your PDF with a strong password ensures only authorized recipients can view its contents.",
                "Because SealPDF encrypts your document locally in the browser, neither your file nor your password ever travels over the internet."
            ],
            tips: [
                "Use a strong passphrase of at least 12 characters combining letters, numbers, and symbols.",
                "Share the password over a separate channel (such as SMS or a messaging app) rather than in the same email as the PDF.",
                "Store a master unencrypted copy in an encrypted local vault in case you ever lose the shared password."
            ],
            relatedGuide: { path: "/guides/pdf-security-guide", label: "The Ultimate Guide to PDF Security" }
        }
    },
    'redact': {
        title: "Redact PDF Online — Permanently Hide Sensitive Information",
        description: "Black out text and images to remove private data from your documents. Unlike simple black boxes, our tool securely removes the underlying data.",
        features: [
            { icon: EyeOff, title: "Secure Redaction", text: "True data removal, not just visual masking. Information is gone forever" },
            { icon: Scissors, title: "Precision Highlighting", text: "Draw boxes over exactly what you want to hide: names, IDs, or numbers" },
            { icon: Zap, title: "Fast Obfuscation", text: "Process large documents with multiple redactions in seconds" },
            { icon: Lock, title: "Compliance Ready", text: "Meet GDPR and HIPAA privacy standards by properly sanitizing documents" }
        ],
        details: [
            {
                title: "Safe Information Sharing",
                text: "Redact Social Security numbers, addresses, and private contact info before making documents public or sharing with third parties.",
                icon: EyeOff
            },
            {
                title: "Irreversible Process",
                text: "Our tool ensures that redacted information cannot be recovered by searching or selecting text in the final PDF.",
                icon: Shield
            }
        ],
        steps: [
            { title: "Upload Document", text: "Choose the PDF file that contains sensitive information." },
            { title: "Mark Areas", text: "Drag your cursor to draw black boxes over the text or images you want to hide." },
            { title: "Redact & Download", text: "Apply the redactions and download a clean, secure version of your document." }
        ],
        faqs: [
            { question: "Is redaction different from drawing a box?", answer: "Yes! Simply drawing a box leaves the text underneath searchable. Our tool deletes the underlying data." },
            { question: "Can I redact images?", answer: "Absolutely. You can draw redaction boxes over any part of the page, including photos and logos." },
            { question: "Is my original file safe?", answer: "Your original stays on your computer. We provide a new, modified version for download." }
        ],
        deepDive: {
            heading: "True Programmatic Redaction vs. Drawing Black Boxes",
            paragraphs: [
                "One of the most common data-leak mistakes happens when someone covers sensitive text with a black rectangle in an editor. Anyone who receives that PDF can simply drag-select underneath the box, copy-paste the hidden text, or delete the rectangle.",
                "True redaction permanently purges the underlying text characters, vector paths, or image regions from the PDF structure before applying the blackout mark. Once redacted and downloaded, the removed data cannot be searched, copied, or recovered."
            ],
            tips: [
                "Always test your redacted PDF by trying to select and copy the blackened area or searching for a redacted keyword.",
                "Use Redact PDF for Social Security numbers, bank account digits, medical identifiers, and confidential pricing.",
                "Remember to redact both the main body and any recurring headers or footers that repeat sensitive client names."
            ],
            relatedGuide: { path: "/guides/pdf-security-guide", label: "The Ultimate Guide to PDF Security & Redaction" }
        }
    },
    'img2pdf': {
        title: "Image to PDF Converter — Turn Photos into PDF Documents",
        description: "Convert JPG, PNG, BMP, and GIF images into high-quality PDFs. Create a single PDF from multiple images or one per page. Perfect for scanning documents with your phone.",
        features: [
            { icon: ImageIcon, title: "Universal Formats", text: "Full support for JPG, PNG, WebP, and more" },
            { icon: Layout, title: "Layout Optimization", text: "Adjust page size, orientation, and margins for a professional look" },
            { icon: Merge, title: "Combine Images", text: "Merge dozens of photos into a single, organized PDF file" },
            { icon: Zap, title: "No Compression Blur", text: "Keep your images sharp and clear in the resulting PDF" }
        ],
        details: [
            {
                title: "Digitize Your Paperwork",
                text: "Take photos of receipts, homework, or IDs and turn them into a clean PDF ready for submission or archiving.",
                icon: ImageIcon
            },
            {
                title: "Portfolio Creation",
                text: "Combine your designs or photography into a single PDF portfolio that looks professional on any device.",
                icon: Layout
            }
        ],
        steps: [
            { title: "Upload Images", text: "Select all the image files you want to convert from your gallery or folder." },
            { title: "Configure Layout", text: "Arrange images in order and choose page orientation (Portrait or Landscape)." },
            { title: "Convert & Save", text: "Merge the images into a single PDF or download them individually." }
        ],
        faqs: [
            { question: "What image types work best?", answer: "JPG and PNG provide the best results, but we support most standard web formats." },
            { question: "Can I rearrange images after uploading?", answer: "Yes, you can drag and drop the thumbnails to change the page order before converting." },
            { question: "Is there a limit on how many images?", answer: "You can convert up to 50 images in one go for free." }
        ],
        deepDive: {
            heading: "Turning Photos and Scans Into Standardized PDF Documents",
            paragraphs: [
                "Sending a dozen loose JPG or PNG photos of receipts, IDs, or handwritten notes makes it hard for recipients to view or print them in order. Converting images into a single PDF packages every photo into uniform pages with consistent margins and orientation.",
                "SealPDF lets you choose A4, Letter, or Fit-to-Image sizing, set portrait or landscape orientation, and adjust page margins so phone photos look like clean, printable documents."
            ],
            tips: [
                "Use A4 or US Letter with small margins when submitting scanned forms to portals that require standard paper sizes.",
                "Choose Fit-to-Image when preserving high-resolution artwork or wide screenshots without cropping.",
                "If the resulting PDF exceeds an upload limit, run it through Compress PDF afterward."
            ],
            relatedGuide: { path: "/guides/convert-images-and-google-drive-docs-to-pdf", label: "Converting JPGs & Drive Docs Into Print-Ready PDFs" }
        }
    },
    'pdf2jpg': {
        title: "PDF to JPG Converter — Extract Images or Flatten Pages",
        description: "Convert PDF pages into high-resolution JPG images. Perfect for sharing pages on social media or using document content in image editors.",
        features: [
            { icon: ImageIcon, title: "High-Res Extraction", text: "Export every page as a sharp, high-quality image file" },
            { icon: Zap, title: "Bulk Conversion", text: "Turn a 50-page PDF into a collection of images in seconds" },
            { icon: Smartphone, title: "No App Needed", text: "Convert documents directly from your mobile browser anywhere" },
            { icon: ArrowDownToLine, title: "ZIP Download", text: "Get all your converted images in one convenient, compressed archive" }
        ],
        details: [
            {
                title: "Portability & Compatibility",
                text: "JPGs are viewable on every device without a PDF reader. Perfect for embedding document pages into websites or presentations.",
                icon: Zap
            },
            {
                title: "Crystal Clear Quality",
                text: "Our converter preserves text clarity and image detail so your output looks as good as the original PDF.",
                icon: ImageIcon
            }
        ],
        steps: [
            { title: "Upload PDF", text: "Choose the document you want to convert into images." },
            { title: "Select Mode", text: "Choose between 'Entire Pages' or 'Extract Images' (if available)." },
            { title: "Download Images", text: "Wait for the process to finish and download your JPGs as a ZIP file." }
        ],
        faqs: [
            { question: "Does it convert every page?", answer: "Yes, each page of your PDF becomes a separate JPG image." },
            { question: "What is the image resolution?", answer: "We use a high DPI setting typically resulting in 150-300 DPI for sharp text." },
            { question: "Is it safe for private files?", answer: "Absolutely. All processing happens locally in your browser, so private files never leave your device." }
        ],
        deepDive: {
            heading: "When to Convert PDF Pages Into JPG Images",
            paragraphs: [
                "While PDFs are ideal for archiving and printing, websites, social media platforms, slide decks, and messaging apps often require standard image formats like JPG. Converting PDF pages to JPG lets you embed a report page in a presentation, share a flyer on social media, or preview a document on devices without a PDF reader.",
                "SealPDF renders each page at high resolution directly in your browser and packages multi-page exports into a convenient ZIP archive."
            ],
            tips: [
                "Extract only the specific pages you need first if you have a 50-page PDF and only want 2 slide images.",
                "Use high-DPI rendering when converting charts or small-print diagrams so labels stay readable.",
                "Keep the original PDF if you still need selectable text or vector scaling later."
            ],
            relatedGuide: { path: "/guides/pdf-to-word-jpg-conversion-integrity", label: "PDF to Word & JPG Conversion Integrity Guide" }
        }
    },
    'crop': {
        title: "Crop PDF Online — Trim Margins and Adjust Page Size",
        description: "Remove unwanted white space or focus on a specific area of your PDF pages. Precise cropping for better readability on small screens.",
        features: [
            { icon: Crop, title: "Visual Cropping", text: "Use our interactive tool to select exactly the area you want to keep" },
            { icon: Layout, title: "Apply to All", text: "Crop the entire document consistently or page by page" },
            { icon: Zap, title: "Instant Preview", text: "See exactly what your cropped document will look like before processing" },
            { icon: Shield, title: "Secure Workflow", text: "Professional processing that keeps your data confidential" }
        ],
        details: [
            {
                title: "Optimize for Mobile",
                text: "Remove large margins from academic papers or reports to make the text larger and easier to read on e-readers and phones.",
                icon: Smartphone
            },
            {
                title: "Professional Formatting",
                text: "Trim off scan artifacts or printer marks to give your documents a clean, professional finish.",
                icon: Crop
            }
        ],
        steps: [
            { title: "Upload PDF", text: "Choose the document you want to crop or resize." },
            { title: "Select Area", text: "Draw a box over the part of the page you want to keep." },
            { title: "Crop & Download", text: "Apply the crop and save your newly formatted PDF file." }
        ],
        faqs: [
            { question: "Can I crop all pages at once?", answer: "Yes, you can choose to apply the same crop parameters to every page in the document." },
            { question: "Does cropping reduce file size?", answer: "It can slightly reduce size, though its main purpose is visual layout adjustment." },
            { question: "Can I undo a crop?", answer: "You can adjust the crop box as much as you like before clicking the final 'Crop' button." }
        ],
        deepDive: {
            heading: "Trimming Excess White Space and Fixing Inconsistent Page Sizes",
            paragraphs: [
                "Scanned books, exported CAD drawings, and academic papers often include wide white margins, printer crop marks, or dark scanner borders that waste screen space on tablets and e-readers. Cropping adjusts the PDF CropBox/MediaBox so only the content area is displayed.",
                "Because cropping updates page boundaries cleanly without rasterizing text, your fonts and vector lines stay sharp at every zoom level."
            ],
            tips: [
                "Preview how your crop box aligns on both odd and even pages if a scanned book has alternating inner/outer margins.",
                "Trim dark scanner edges before printing to save toner and make pages look professionally formatted.",
                "Use Crop PDF alongside Rotate PDF when standardizing mixed-format document packets."
            ],
            relatedGuide: { path: "/guides/pdf-page-margins-crop-and-print-prep", label: "Preparing PDFs for Print & Digital Reading" }
        }
    },
    'numberer': {
        title: "Add Page Numbers to PDF — Organize Your Documents",
        description: "Add professional page numbering to your PDF files. Customize position, font, size, and starting number with ease.",
        features: [
            { icon: Hash, title: "Custom Positioning", text: "Place numbers at the top, bottom, left, right, or center of the page" },
            { icon: Type, title: "Font & Style", text: "Choose fonts and colors that match your document's branding" },
            { icon: Layout, title: "Range Control", text: "Start numbering from any page or exclude the cover page" },
            { icon: Zap, title: "Fast Application", text: "Process hundreds of pages in a blink of an eye" }
        ],
        details: [
            {
                title: "Better Navigation",
                text: "Make long documents easier to read and reference with clear, consistent page numbering throughout.",
                icon: Hash
            },
            {
                title: "Fine-Grained Setup",
                text: "Skip the first page, start from number 5, or use 'Page X of Y' formats to meet any professional requirement.",
                icon: FileText
            }
        ],
        steps: [
            { title: "Select PDF", text: "Upload the document you want to add page numbers to." },
            { title: "Customize", text: "Choose where the numbers should appear and select your preferred font and style." },
            { title: "Download", text: "Click the add button and download your newly numbered PDF document." }
        ],
        faqs: [
            { question: "Where can I place the numbers?", answer: "We support 6 standard positions: Top Left, Center, Right, and Bottom Left, Center, Right." },
            { question: "Can I skip the first page?", answer: "Yes, you can specify which page the numbering should start on." },
            { question: "Is it free for large PDFs?", answer: "Yes, you can add numbers to PDFs of any length for zero cost." }
        ],
        deepDive: {
            heading: "Formatting Clean Page Numbers for Reports, Theses, and Legal Bundles",
            paragraphs: [
                "When you merge multiple PDFs into a single contract, court exhibit, or academic thesis, each source file often lacks continuous numbering. Adding unified page numbers makes it easy for reviewers to reference exact pages during meetings or audits.",
                "SealPDF lets you pick the corner or center position, choose formatting styles (like 'Page 1 of 10' or '1'), set starting numbers, and skip cover pages when needed."
            ],
            tips: [
                "Place numbers in the bottom-right or bottom-center margin with enough padding so they don't overlap existing footers.",
                "Always merge and reorder your pages first, then apply page numbering as your final step.",
                "Use 'Page X of Y' formatting on legal and financial packets so recipients can confirm no pages are missing."
            ],
            relatedGuide: { path: "/guides/pdf-page-numbering-and-bates-formatting", label: "Adding Professional Page Numbers to PDFs" }
        }
    },
    'remover_tool': {
        title: "Smart Watermark Remover — Clean Your PDFs Professionally",
        description: "Remove unwanted text and image watermarks from your PDF documents. Our smart tool identifies recurring elements and cleans them without damaging your content.",
        features: [
            { icon: Sparkles, title: "Smart Identification", text: "Automatically detect and target recurring watermark patterns" },
            { icon: EyeOff, title: "Clean Results", text: "Leave your document looking original and artifact-free" },
            { icon: Shield, title: "Safe & Secure", text: "All processing is private. We never share your cleaned documents" },
            { icon: Zap, title: "Instant Cleanup", text: "Save hours of manual editing with our specialized removal algorithms" }
        ],
        details: [
            {
                title: "Restore Document Clarity",
                text: "Remove 'Draft', 'Sample', or old branding to make your documents professional again for presentation or redistribution.",
                icon: Sparkles
            },
            {
                title: "Deep Stream Analysis",
                text: "Our tool goes beyond simply covering watermarks; it attempts to excise them from the PDF's internal structure for the cleanest possible result.",
                icon: Scissors
            }
        ],
        steps: [
            { title: "Upload PDF", text: "Select the PDF file that contains the watermarks you want to remove." },
            { title: "Select Watermark", text: "Identify the text or image pattern that represents the watermark." },
            { title: "Remove & Save", text: "Process the document and download the clean, watermark-free version." }
        ],
        faqs: [
            { question: "Does it work on every watermark?", answer: "It works best on structural watermarks. Scanned-in 'baked' watermarks might require different techniques." },
            { question: "Will my text remain editable?", answer: "In most cases, yes. We aim to only remove the watermark layers while leaving text content intact." },
            { question: "Is there a file limit?", answer: "We support files up to 50MB for watermark removal." }
        ],
        deepDive: {
            heading: "How Structural Watermark Removal Differs From Visual Masking",
            paragraphs: [
                "Many basic PDF tools try to hide a watermark by painting white boxes over it, which often erases nearby text or leaves behind ghost artifacts. SealPDF's Smart Watermark Remover inspects the PDF's internal object tree to identify recurring overlay elements—such as repeating 'DRAFT' stamps or background logos—and removes them structurally.",
                "This approach preserves your underlying paragraphs, tables, and vector illustrations intact, provided you own or have authorization to clean the document."
            ],
            tips: [
                "Only remove watermarks from documents you own or are authorized to modify (such as removing your own 'DRAFT' stamp before final release).",
                "Vector/text watermarks added as separate PDF objects clean up much more cleanly than watermarks flattened into a single scanned image.",
                "Always review every page after removal to confirm no legitimate headers or logos were accidentally matched."
            ],
            relatedGuide: { path: "/guides/remove-pdf-watermarks-legally-and-cleanly", label: "Understanding PDF Watermark Removal" }
        }
    },
    'editor': {
        title: "All-in-One PDF Editor — Edit Text, Images, and Shapes",
        description: "Full-featured PDF editing right in your browser. Modify text, add annotations, insert images, and sign documents without any subscription.",
        features: [
            { icon: PenTool, title: "Text Editing", text: "Add, modify, or delete text directly on the PDF page" },
            { icon: ImageIcon, title: "Image Insertion", text: "Place logos, photos, or diagrams exactly where you need them" },
            { icon: Lock, title: "Secure Signing", text: "Add your personal signature to contracts and forms with ease" },
            { icon: Shapes, title: "Drawing Tools", text: "Annotate with lines, shapes, and highlights for better communication" }
        ],
        details: [
            {
                title: "Complete Creative control",
                text: "Stop converting back and forth to Word. Edit your PDF directly and save time on every document task.",
                icon: PenTool
            },
            {
                title: "Professional Markup",
                text: "Perfect for reviewing documents. Add comments, highlight key sections, and collaborate effectively without extra software.",
                icon: FileText
            }
        ],
        steps: [
            { title: "Load Document", text: "Upload the PDF file you want to edit." },
            { title: "Modify Content", text: "Use our toolbar to add text, insert images, or draw on the page." },
            { title: "Save & Export", text: "Download your edited PDF once you've finished your changes." }
        ],
        faqs: [
            { question: "Can I change existing text?", answer: "Yes, our editor allows you to type over or modify existing text in many PDF documents." },
            { question: "Does it support signatures?", answer: "Yes, you can draw your signature or upload an image of it to sign any page." },
            { question: "Is my edited file secure?", answer: "Absolutely. Editing runs directly in your browser so your files stay private on your device." }
        ],
        deepDive: {
            heading: "Annotating, Signing, and Filling PDFs Directly in Your Browser",
            paragraphs: [
                "Whether you need to fill out a non-interactive application form, add a quick signature image, highlight review notes, or draw callout shapes on a blueprint, an in-browser PDF editor saves you from printing, signing by hand, and re-scanning.",
                "SealPDF's editor layers crisp text, uploaded PNG signatures, shapes, and freehand strokes onto any page while keeping the rest of the document untouched."
            ],
            tips: [
                "Upload a transparent PNG of your handwritten signature for the cleanest look on contracts and consent forms.",
                "Match the font size and color of existing form fields when typing into static PDFs.",
                "After signing an agreement, consider protecting it with an Owner Password if you want to discourage further edits."
            ],
            relatedGuide: { path: "/guides/pdf-security-guide", label: "The Ultimate Guide to PDF Security & Document Integrity" }
        }
    },
    'pdf2word': {
        title: "PDF to Word Converter — Convert PDF to Editable DOCX",
        description: "Transform your PDF documents into editable Microsoft Word files. Our tool extracts text and preserves basic formatting so you can edit your content easily in Word or Google Docs.",
        features: [
            { icon: FileText, title: "Editable Word Files", text: "Get high-quality .docx files that you can edit, format, and share" },
            { icon: Zap, title: "Fast Extraction", text: "Our advanced text extraction engine processes pages in seconds" },
            { icon: Shield, title: "100% Private", text: "Your documents are processed locally in your browser for maximum security" },
            { icon: Smartphone, title: "No Software Needed", text: "Convert PDFs to Word on any device without installing Office or Acrobat" }
        ],
        details: [
            {
                title: "Unlock Your Content",
                text: "Stop retyping documents from scratch. Convert reports, essays, and contracts into Word format to make changes effortlessly.",
                icon: FileText
            },
            {
                title: "Preserve Text Integrity",
                text: "We focus on high-fidelity text extraction to ensure your words are captured accurately, page by page.",
                icon: Zap
            }
        ],
        steps: [
            { title: "Upload PDF", text: "Select the PDF file you want to convert into an editable Word document." },
            { title: "Convert to Word", text: "Click the convert button and wait for our engine to extract the text content." },
            { title: "Download DOCX", text: "Once finished, download your new Word file and start editing immediately." }
        ],
        faqs: [
            { question: "Can I edit the converted Word file?", answer: "Yes, the resulting .docx file is fully editable in Microsoft Word, Google Docs, and LibreOffice." },
            { question: "Does it preserve images?", answer: "The current version focus on high-quality text extraction. Complex image layouts may require manual adjustment in Word." },
            { question: "Is it really free?", answer: "Yes, our PDF to Word converter is completely free to use with no hidden costs or watermarks." }
        ],
        deepDive: {
            heading: "How PDF to DOCX Conversion Reconstructs Editable Layouts",
            paragraphs: [
                "PDFs store text as exact X/Y coordinates on a fixed canvas rather than flowing paragraphs and tables. Converting a PDF back into an editable Word (.docx) document requires grouping nearby characters into lines, paragraphs, columns, and table cells.",
                "SealPDF analyzes text blocks and spacing to produce clean, editable DOCX files you can immediately revise in Microsoft Word, Google Docs, or LibreOffice."
            ],
            tips: [
                "If your source PDF is a flat image scan with no selectable text, run OCR PDF first so the text becomes recognizable.",
                "Use standard system fonts (Arial, Calibri, Times New Roman) in Word after conversion to avoid unexpected line shifts.",
                "Complex multi-column brochures may need minor margin tweaks after conversion—review tables carefully."
            ],
            relatedGuide: { path: "/guides/pdf-to-word-jpg-conversion-integrity", label: "PDF to Word & JPG Conversion Integrity Guide" }
        }
    },
    'ocr': {
        title: "OCR PDF Online Free | Make Scanned PDFs Searchable",
        description: "Convert scanned, image-based PDFs into fully searchable and selectable documents in seconds. Supports 24 languages (up to 4 simultaneously) while preserving your original page layout 100% locally in your browser.",
        features: [
            { icon: Sparkles, title: "Make PDFs Searchable", text: "Adds an invisible, selectable text layer so you can Ctrl+F, highlight, and copy text" },
            { icon: Layers, title: "24 Languages Supported", text: "Recognize English, Spanish, Arabic, Chinese, Japanese, French, German, and more — up to 4 at once" },
            { icon: Shield, title: "100% Private Browser OCR", text: "Powered by WebAssembly OCR directly on your device; your scanned files never leave your computer" },
            { icon: Smartphone, title: "Preserves Original Layout", text: "Your original scan quality, images, and visual appearance remain completely intact" }
        ],
        details: [
            {
                title: "Invisible Searchable Text Layer",
                text: "Our OCR engine analyzes each scanned page, detects word bounding boxes, and embeds an invisible text layer aligned to the exact position of the scanned text—making every page searchable without altering how it looks.",
                icon: FileText
            },
            {
                title: "Multi-Language & Hybrid PDF Support",
                text: "Select up to 4 languages simultaneously for multilingual documents, and choose whether to OCR all pages or automatically skip pages that already contain selectable digital text.",
                icon: Zap
            }
        ],
        steps: [
            { title: "Upload Scanned PDF", text: "Click \"Select PDF file\" or drag and drop your scanned or image-based PDF into the workspace." },
            { title: "Select Document Languages", text: "Pick up to 4 languages present in your document and choose your OCR accuracy and page mode." },
            { title: "Download Searchable PDF", text: "Run OCR in your browser and download your searchable PDF or copy the extracted plain text." }
        ],
        faqs: [
            { question: "What does OCR PDF do?", answer: "Optical Character Recognition (OCR) reads text inside scanned images or photographed PDF pages and embeds an invisible, selectable text layer on top so you can search (Ctrl+F), highlight, and copy text." },
            { question: "Will OCR change how my PDF looks?", answer: "No. Your original scanned pages and visual appearance remain untouched—the recognized text is placed in a transparent layer directly over the matching words." },
            { question: "How many languages can I select?", answer: "You can choose from 24 supported languages and select up to 4 languages simultaneously for mixed-language documents." },
            { question: "Are my scanned documents uploaded to a server?", answer: "No. OCR runs 100% locally in your web browser using WebAssembly (Tesseract.js). Your documents never leave your device." },
            { question: "Can I also copy or download the extracted text?", answer: "Yes! Once OCR finishes, you can preview all recognized text, copy it to your clipboard with one click, or download it as a .txt file alongside your searchable PDF." }
        ],
        deepDive: {
            heading: "Turning Flat Image Scans Into Searchable, Accessible Documents",
            paragraphs: [
                "When you scan a paper contract, book chapter, or receipt, the resulting PDF is essentially a stack of photos—you cannot press Ctrl+F to search for a clause, copy a paragraph, or use a screen reader. Optical Character Recognition (OCR) solves this by analyzing each page image and embedding an invisible, accurately aligned text layer beneath it.",
                "Because SealPDF runs Tesseract OCR directly inside your browser via WebAssembly, even confidential legal, medical, or financial scans can be made searchable without uploading them to a cloud server."
            ],
            tips: [
                "Select the exact document language (or multiple languages) before starting OCR for dramatically higher character accuracy.",
                "Rotate any sideways or upside-down scans first—OCR accuracy drops sharply on tilted text.",
                "Higher-contrast, 300 DPI scans yield near-perfect recognition compared to dim smartphone photos."
            ],
            relatedGuide: { path: "/guides/ocr-scanned-pdf-searchable-text", label: "How OCR Turns Scanned PDFs Into Searchable Text" }
        }
    },
    'gdrive2pdf': {
        title: "Google Drive to PDF — Convert Drive, Docs, Slides & Sheets to PDF",
        description: "Paste any Google Drive, Google Docs, Google Slides, or Google Sheets link and convert it to a clean, high-fidelity PDF in seconds. No extensions or software required.",
        features: [
            { icon: Zap, title: "Instant Link Conversion", text: "Supports Google Docs, Google Slides, Google Sheets, and shared Google Drive file links" },
            { icon: FileText, title: "Live Document Preview", text: "Preview your shared Google Drive document right inside the workspace before exporting" },
            { icon: Shield, title: "Direct & Private Export", text: "Exports directly from Google's native document data using your browser session—no third-party storage" },
            { icon: Smartphone, title: "Custom Sheet Layout", text: "Choose paper size (A4 / Letter), orientation, fit-to-width, and gridlines for Google Sheets" }
        ],
        details: [
            {
                title: "All Google Workspace Formats",
                text: "Automatically detects whether your pasted URL is a Google Doc, Google Slides presentation, Google Sheets spreadsheet, or standard Google Drive file and builds the optimal PDF export.",
                icon: Layers
            },
            {
                title: "High-Fidelity Native Export",
                text: "Instead of taking blurry screenshots, our converter exports directly from Google's vector document engine so text stays sharp, selectable, and searchable.",
                icon: Sparkles
            }
        ],
        steps: [
            { title: "Copy Google Drive Link", text: "Copy the shareable URL from Google Drive, Google Docs, Google Slides, or Google Sheets." },
            { title: "Paste & Configure", text: "Paste the link into the converter, preview the document, and adjust PDF export options if needed." },
            { title: "Convert & Download PDF", text: "Click Convert to PDF to download your high-resolution PDF document immediately." }
        ],
        faqs: [
            { question: "Which Google Drive links are supported?", answer: "We support Google Docs (docs.google.com/document), Google Slides (docs.google.com/presentation), Google Sheets (docs.google.com/spreadsheets), and standard Google Drive file links (drive.google.com/file/d/... or open?id=...)." },
            { question: "Does the link need to be public?", answer: "If you are signed into Google in your browser with access to the file, direct export works even for private/shared files. For anyone else, set sharing to 'Anyone with the link'." },
            { question: "Are my Google Drive files stored on your servers?", answer: "No. Everything runs directly in your browser—your link is parsed locally and exported straight from Google." },
            { question: "Can I customize page size and orientation?", answer: "Yes! For Google Sheets exports, you can customize Paper Size (A4, Letter, Legal), Orientation (Portrait or Landscape), Fit to Width, and Gridlines." }
        ],
        deepDive: {
            heading: "Exporting Google Docs, Slides, and Sheets to Clean PDFs",
            paragraphs: [
                "Sharing a live Google Doc or Slides link isn't always ideal when you need a locked, universal snapshot for clients, job portals, or print shops. Converting shared Google Drive links directly into PDF freezes your layout, fonts, and charts so every recipient sees the exact same page.",
                "Once your Google Drive file is exported as a PDF, you can immediately chain it into SealPDF's Merge, Compress, Watermark, or Protect tools without switching apps."
            ],
            tips: [
                "Make sure the Google Drive link sharing setting is set to 'Anyone with the link can view' before pasting the URL.",
                "For wide Google Sheets, review page breaks in the exported PDF and use Crop or Compress if needed.",
                "Add a 'CONFIDENTIAL' watermark or password immediately after exporting sensitive Drive proposals."
            ],
            relatedGuide: { path: "/guides/convert-images-and-google-drive-docs-to-pdf", label: "Converting Images & Google Drive Files to PDF" }
        }
    },
    'replace_watermark': {
        title: "Replace PDF Watermark — Remove Old & Add New in One Pass",
        description: "Strip existing text, vector, or logo watermarks and stamp your new custom text or image watermark onto your PDF in a single workflow.",
        features: [
            { icon: Sparkles, title: "2-in-1 Replacement", text: "Clean old watermarks and stamp new branding in one pass" },
            { icon: Type, title: "Custom Text or Logo", text: "Stamp diagonal text or PNG/JPG logos with full opacity & angle control" },
            { icon: EyeOff, title: "Deep Stream Scrubbing", text: "Removes rotated text, pastel vectors, repeating XObjects, and header/footer domains" },
            { icon: Shield, title: "100% Browser Private", text: "All removal and watermarking happens locally on your device" }
        ],
        details: [
            {
                title: "Swap Branding Instantly",
                text: "Save time by removing 'DRAFT', third-party domains, or old logos and applying your own watermark without exporting twice.",
                icon: Layers
            },
            {
                title: "Live Before & After Preview",
                text: "Inspect the cleaned and re-watermarked page directly on the interactive canvas before downloading the final document.",
                icon: FileText
            }
        ],
        steps: [
            { title: "Upload PDF", text: "Select the PDF whose watermark you want to remove and replace." },
            { title: "Configure Removal & New Stamp", text: "Review auto-detected watermarks in Step 1, then customize your new text or image watermark in Step 2." },
            { title: "Replace & Download", text: "Preview the result and click Remove Old & Add New Watermark to download your updated PDF." }
        ],
        faqs: [
            { question: "Does this remove the old watermark before adding the new one?", answer: "Yes! It strips the selected/detected old watermark layers first and then stamps your new watermark cleanly in the same pass." },
            { question: "Can I use an image logo as the replacement watermark?", answer: "Yes. Switch Step 2 to Image mode and upload any PNG or JPG logo with custom scale, opacity, and position." },
            { question: "Are original text and equations preserved?", answer: "Yes. Text, tables, underlines, and equations stay sharp and selectable." }
        ],
        deepDive: {
            heading: "Replacing PDF Watermarks Without Double-Processing Quality Loss",
            paragraphs: [
                "Normally, swapping a watermark on a PDF requires running a watermark remover, saving the file, uploading it to an add-watermark tool, and saving again. Combining both stages in memory executes structural stream scrubbing and new watermark stamping in a single pass.",
                "You can auto-strip diagonal stamps, translucent overlays, pastel/gray vector watermarks, and repeating domain headers/footers, then immediately stamp your own text or brand logo with exact opacity and page-range control."
            ],
            tips: [
                "Use 'Preview Final Result' to verify both the old watermark removal and the new watermark placement on the page.",
                "If a stubborn raster watermark remains, drag a selection box over it and enable Deep AI Inpainting.",
                "Specify a page range in Step 2 if you want to skip adding the new watermark to cover pages."
            ],
            relatedGuide: { path: "/guides/document-watermark-protection", label: "Adding & Replacing PDF Watermarks Cleanly" }
        }
    }
};

