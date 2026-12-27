/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: MediaFrame
 * 📜 PURPOSE: One product screenshot or one product video in a frame the
 *             theme styles, with an optional caption. The screenshot follows
 *             the light or dark theme, and a video with no source yet shows
 *             its poster as a placeholder.
 * 🔗 RELATES: [[MarketingHero]], [[SiteHeader]], [[EnterpriseTheme]]
 * ⚡ FLOW: [Static page] -> [mediaframe.css] -> [Framed media, no script]
 *         [Consumer App] -> [createMediaFrame(c, options)] -> [Framed media]
 * ----------------------------------------------------------------------------
 */

// @entrypoint

// ============================================================================
// CONSTANTS
// ============================================================================

/** Log prefix for all console messages from this component. */
const LOG_PREFIX = "[MediaFrame]";

const _lu = (typeof window.createLogUtility === "function")
    ? window.createLogUtility().getLogger(LOG_PREFIX.slice(1, -1))
    : null;
const LOCAL_HOSTS = /^(localhost|127\.0\.0\.1|\[::1\]|.+\.localhost)$/;
// LOG-6. Read per call, never captured. A const freezes the flag at script
// evaluation, so a console toggle on a live page did nothing. The semantics
// match isGlobalFlagSet in logutility.ts: unset means "decide from the host"
// for debug and "off" for trace. See FRONTEND_LOGGING.md section 1.3.
function _dbg(): boolean
{
    const f = window.__ebt_debug_logging;
    return f === undefined ? LOCAL_HOSTS.test(location.hostname) : !!f;
}
function logInfo(...a: unknown[]): void
{
    _lu ? _lu.info(...a) : console.log(new Date().toISOString(), "[INFO]", LOG_PREFIX, ...a);
}
function logWarn(...a: unknown[]): void
{
    _lu ? _lu.warn(...a) : console.warn(new Date().toISOString(), "[WARN]", LOG_PREFIX, ...a);
}
function logError(...a: unknown[]): void
{
    _lu ? _lu.error(...a) : console.error(new Date().toISOString(), "[ERROR]", LOG_PREFIX, ...a);
}
function logDebug(...a: unknown[]): void
{
    _lu ? _lu.debug(...a) : _dbg() && console.debug(new Date().toISOString(), "[DEBUG]", LOG_PREFIX, ...a);
}
function _trc(): boolean { return !!window.__ebt_trace_logging; }
function logTrace(...a: unknown[]): void
{
    _lu ? _lu.trace(...a) : _trc() && console.debug(new Date().toISOString(), "[TRACE]", LOG_PREFIX, ...a);
}

// LOG-4a DECLARES THE SHIM PREAMBLE IN EVERY COMPONENT, whether it calls
// every level or not, so a developer adding a log line never has to wire
// one up. `noUnusedLocals` is on (UNUSED-1), and this reference is what
// says that uniformity is deliberate rather than an oversight. The trace
// shim serves the observer that swaps a playable video's poster (M12).
void [logInfo, logWarn, logError, logDebug, logTrace];

/** The ratio class for each ratio the stylesheet defines (M8). */
const RATIO_CLASSES: Record<MediaFrameRatio, string> =
{
    "16:9": "mediaframe-ratio-16x9",
    "4:3": "mediaframe-ratio-4x3",
    "3:2": "mediaframe-ratio-3x2",
    "1:1": "mediaframe-ratio-1x1",
};

/** The strings a frame shows, in English. */
const DEFAULT_LABELS: Required<MediaFrameLabels> =
{
    soon: "Video coming soon",
    transcript: "Read the transcript",
};

// ============================================================================
// INTERFACES
// ============================================================================

/** A frame's aspect ratio. */
export type MediaFrameRatio = "16:9" | "4:3" | "3:2" | "1:1";

/** A screenshot, with an optional copy for the dark theme. */
export interface MediaFrameImage
{
    /** The image, or the light theme's image when `dark` is given. */
    src: string;
    /** The dark theme's image, shown when data-bs-theme is "dark". */
    dark?: string;
    /** The image's text alternative. "" marks a decorative image. */
    alt: string;
    /** The image's width in pixels, so the page reserves its space. */
    width: number;
    /** The image's height in pixels, so the page reserves its space. */
    height: number;
    /** Loads at once with a high priority, for the first image on a page. Default: false, loaded lazily. */
    eager?: boolean;
}

/** A video's captions track. */
export interface MediaFrameCaptions
{
    /** The WebVTT file. */
    src: string;
    /** The language of the captions, such as "en". */
    srclang: string;
    /** The track's name in the player's menu, such as "English". */
    label: string;
}

/** A video, or a placeholder for one with no source yet. */
export interface MediaFrameVideo
{
    /** The poster image, shown before the video plays and as the placeholder. */
    poster: string;
    /**
     * The poster for the dark theme. A placeholder then holds a light and a dark video, which the stylesheet
     * swaps. A playable video holds one, whose poster the factory swaps when the theme changes.
     */
    posterDark?: string;
    /** The video's width in pixels, so the page reserves its space. */
    width: number;
    /** The video's height in pixels, so the page reserves its space. */
    height: number;
    /** The video file. Without it, the frame is a placeholder. */
    src?: string;
    /** The file's media type, such as "video/mp4". */
    type?: string;
    /** The captions track. Required for a video with a source, unless speech is false. */
    captions?: MediaFrameCaptions;
    /** False for a video with no speech, which then needs no captions. Default: true. */
    speech?: boolean;
    /** A link to the transcript, shown in the caption. */
    transcript?: { href: string; text?: string };
}

/** The strings a frame shows. */
export interface MediaFrameLabels
{
    /** The placeholder's label. Default: "Video coming soon". */
    soon?: string;
    /** The transcript link's text when the link gives none. Default: "Read the transcript". */
    transcript?: string;
}

/** Configuration options for the MediaFrame component. */
export interface MediaFrameOptions
{
    /** A screenshot. Give image or video, never both. */
    image?: MediaFrameImage;
    /** A video, or a placeholder for one. Give image or video, never both. */
    video?: MediaFrameVideo;
    /** The caption under the media. */
    caption?: string;
    /** The frame's aspect ratio. Default: "16:9". */
    ratio?: MediaFrameRatio;
    /** No border, corners, surface or shadow, for an illustration drawn on the page's own background. */
    plain?: boolean;
    /** The strings the frame shows. English by default. */
    labels?: MediaFrameLabels;
    /** Additional CSS class(es) on the root. */
    cssClass?: string;
}

/** The MediaFrame surface a factory caller receives. */
export interface MediaFrameHandle
{
    /** Removes the frame from the page. Idempotent. */
    destroy(): void;
    getElement(): HTMLElement | null;
}

// ============================================================================
// DOM HELPERS
// ============================================================================

/** Create an element with an optional class name. */
function createElement(tag: string, className?: string): HTMLElement
{
    const el = document.createElement(tag);
    if (className)
    {
        el.className = className;
    }
    return el;
}

/** Set each attribute in order. */
function setAttrs(el: Element, attrs: Array<[string, string]>): void
{
    for (const [name, value] of attrs)
    {
        el.setAttribute(name, value);
    }
}

/** Find the container from its id, or take the element given. */
function resolveContainer(container: string | HTMLElement): HTMLElement
{
    if (typeof container !== "string")
    {
        return container;
    }
    const found = document.getElementById(container);
    if (!found)
    {
        throw new Error(`${LOG_PREFIX} Container "${container}" was not found. `
            + "Insert the element before creating the frame.");
    }
    return found;
}

/** True for a positive number of pixels. */
function isSize(n: unknown): boolean
{
    return typeof n === "number" && Number.isFinite(n) && n > 0;
}

// ============================================================================
// CHECKS: what the markup cannot enforce (M2, M5)
// ============================================================================

function checkOptions(options: MediaFrameOptions): void
{
    if ((options.image === undefined) === (options.video === undefined))
    {
        throw new Error(`${LOG_PREFIX} Give image or video, and not both.`);
    }
    if (options.ratio !== undefined && !(options.ratio in RATIO_CLASSES))
    {
        throw new Error(`${LOG_PREFIX} ratio "${options.ratio}": the ratios are ${Object.keys(RATIO_CLASSES)
            .join(", ")}.`);
    }
    const media = options.image ?? options.video as MediaFrameVideo;
    if (!isSize(media.width) || !isSize(media.height))
    {
        throw new Error(`${LOG_PREFIX} width and height are required, in pixels, so the page reserves the space.`);
    }
    if (options.image && typeof options.image.alt !== "string")
    {
        throw new Error(`${LOG_PREFIX} image.alt is required. Use "" for a decorative image.`);
    }
    if (options.video) { checkVideo(options.video); }
}

function checkVideo(video: MediaFrameVideo): void
{
    if (typeof video.poster !== "string" || video.poster.length === 0)
    {
        throw new Error(`${LOG_PREFIX} video.poster is required: it shows before the video plays, and as the `
            + "placeholder.");
    }
    if (video.src !== undefined && video.speech !== false && !video.captions)
    {
        throw new Error(`${LOG_PREFIX} video.captions is required for a video with speech. Set speech: false for `
            + "a video with none.");
    }
}

// ============================================================================
// COMPONENT CLASS
// ============================================================================

/**
 * ⚓ COMPONENT: MediaFrame
 *
 * The stylesheet is the contract: a static page that writes the README's
 * markup gets the same frame with no script.
 *
 * @example
 * createMediaFrame("shot-host", {
 *     image: { src: "/shots/board-light.png", dark: "/shots/board-dark.png", alt: "The board",
 *              width: 1600, height: 900 },
 *     caption: "The board, with three agents at work.",
 * });
 */
export class MediaFrame implements MediaFrameHandle
{
    private readonly options: MediaFrameOptions;
    private readonly labels: Required<MediaFrameLabels>;
    private rootEl: HTMLElement | null;
    /** Watches data-bs-theme for a playable video with a dark poster (M12). */
    private themeObserver: MutationObserver | null = null;
    /** Sets that video's poster for the theme now. */
    private applyPoster: (() => void) | null = null;

    constructor(container: HTMLElement, options: MediaFrameOptions)
    {
        checkOptions(options);
        this.options = options;
        this.labels = { ...DEFAULT_LABELS, ...options.labels };
        this.rootEl = this.buildRoot();
        container.appendChild(this.rootEl);
        this.applyPoster?.();
        logInfo("Created", options.image ? "image" : options.video?.src ? "video" : "placeholder");
    }

    /** Removes the frame from the page. Idempotent. */
    destroy(): void
    {
        if (!this.rootEl) { return; }
        this.themeObserver?.disconnect();
        this.themeObserver = null;
        this.applyPoster = null;
        this.rootEl.remove();
        this.rootEl = null;
        logDebug("Destroyed");
    }

    getElement(): HTMLElement | null
    {
        return this.rootEl;
    }

    // ========================================================================
    // DOM CONSTRUCTION
    // ========================================================================

    private buildRoot(): HTMLElement
    {
        const classes = ["mediaframe", RATIO_CLASSES[this.options.ratio ?? "16:9"]];
        if (this.options.plain) { classes.push("mediaframe-plain"); }
        if (this.options.cssClass) { classes.push(this.options.cssClass); }
        const root = createElement("figure", classes.join(" "));
        const media = createElement("div", "mediaframe-media");
        if (this.options.image)
        {
            this.buildImages(media, this.options.image);
        }
        else
        {
            this.buildVideo(media, this.options.video as MediaFrameVideo);
        }
        root.appendChild(media);
        const caption = this.buildCaption();
        if (caption) { root.appendChild(caption); }
        return root;
    }

    /** One image, or a light and a dark one that the stylesheet swaps (M1). */
    private buildImages(media: HTMLElement, image: MediaFrameImage): void
    {
        if (image.dark === undefined)
        {
            media.appendChild(this.buildImage(image.src, image));
            return;
        }
        media.appendChild(this.buildImage(image.src, image, "mediaframe-light"));
        media.appendChild(this.buildImage(image.dark, image, "mediaframe-dark"));
    }

    private buildImage(src: string, image: MediaFrameImage, className?: string): HTMLElement
    {
        const img = createElement("img", className);
        setAttrs(img, [["src", src], ["alt", image.alt], ["width", String(image.width)],
            ["height", String(image.height)]]);
        if (image.eager)
        {
            setAttrs(img, [["loading", "eager"], ["fetchpriority", "high"]]);
        }
        else
        {
            setAttrs(img, [["loading", "lazy"], ["decoding", "async"]]);
        }
        return img;
    }

    /** A playable video, or a placeholder with its label (M4, M6). A dark poster is M12. */
    private buildVideo(media: HTMLElement, video: MediaFrameVideo): void
    {
        if (video.src === undefined && video.posterDark !== undefined)
        {
            media.appendChild(this.buildPosterOnly(video, video.poster, "mediaframe-light"));
            media.appendChild(this.buildPosterOnly(video, video.posterDark, "mediaframe-dark"));
        }
        else
        {
            media.appendChild(this.buildVideoElement(video));
        }
        if (video.src === undefined)
        {
            const soon = createElement("p", "mediaframe-soon");
            soon.textContent = this.labels.soon;
            media.appendChild(soon);
        }
    }

    /** One placeholder video of a light and dark pair, which the stylesheet swaps as it swaps images. */
    private buildPosterOnly(video: MediaFrameVideo, poster: string, className: string): HTMLElement
    {
        const el = createElement("video", `mediaframe-video ${className}`);
        setAttrs(el, [["preload", "none"], ["poster", poster], ["width", String(video.width)],
            ["height", String(video.height)]]);
        return el;
    }

    private buildVideoElement(video: MediaFrameVideo): HTMLElement
    {
        const el = createElement("video", "mediaframe-video");
        if (video.src !== undefined) { el.setAttribute("controls", ""); }
        setAttrs(el, [["preload", "none"], ["poster", video.poster], ["width", String(video.width)],
            ["height", String(video.height)]]);
        if (video.src !== undefined)
        {
            const source = createElement("source");
            source.setAttribute("src", video.src);
            if (video.type) { source.setAttribute("type", video.type); }
            el.appendChild(source);
        }
        if (video.captions)
        {
            const track = createElement("track");
            setAttrs(track, [["kind", "captions"], ["src", video.captions.src], ["srclang", video.captions.srclang],
                ["label", video.captions.label], ["default", ""]]);
            el.appendChild(track);
        }
        if (video.posterDark !== undefined) { this.watchTheme(el, video.poster, video.posterDark); }
        return el;
    }

    /**
     * A playable video has one player, so one poster attribute: it follows data-bs-theme on the nearest
     * element that carries it, as the stylesheet's light and dark rule does (M12).
     */
    private watchTheme(el: HTMLElement, light: string, dark: string): void
    {
        const apply = (): void =>
        {
            const host = (this.rootEl ?? el).closest("[data-bs-theme]");
            const poster = host?.getAttribute("data-bs-theme") === "dark" ? dark : light;
            logTrace("poster", poster);
            if (el.getAttribute("poster") !== poster) { el.setAttribute("poster", poster); }
        };
        this.applyPoster = apply;
        this.themeObserver = new MutationObserver(apply);
        this.themeObserver.observe(document.documentElement,
            { attributes: true, attributeFilter: ["data-bs-theme"], subtree: true });
    }

    /** The caption, with the transcript link, or null when there is neither. */
    private buildCaption(): HTMLElement | null
    {
        const transcript = this.options.video?.transcript;
        if (!this.options.caption && !transcript) { return null; }
        const caption = createElement("figcaption", "mediaframe-caption");
        if (this.options.caption)
        {
            caption.appendChild(document.createTextNode(this.options.caption));
        }
        if (transcript)
        {
            if (this.options.caption) { caption.appendChild(document.createTextNode(" ")); }
            const link = createElement("a", "mediaframe-transcript");
            link.setAttribute("href", transcript.href);
            link.textContent = transcript.text ?? this.labels.transcript;
            caption.appendChild(link);
        }
        return caption;
    }
}

// ============================================================================
// FACTORY
// ============================================================================

/**
 * ⚓ FUNCTION: createMediaFrame
 * Renders a MediaFrame into the container and returns its handle.
 */
export function createMediaFrame(container: string | HTMLElement, options: MediaFrameOptions): MediaFrameHandle
{
    return new MediaFrame(resolveContainer(container), options);
}

// ============================================================================
// GLOBAL EXPORTS
// ============================================================================

window.createMediaFrame = createMediaFrame;
