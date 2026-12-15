/**
 * Flow Sequence Engine
 * --------------------
 * Inspired by Apple's "Flow" scroll-scrubbed animation architecture
 * (https://graydonpleasants.com/posts/flow-apples-secret-weapon/).
 *
 * Models a deterministic 480-frame timeline divided into Keyframes (every 24 frames)
 * and interpolated Diff-Frames in between, with spring-damped scroll scrubbing,
 * high-DPI canvas scaling, and reduced-motion support.
 */

export const TOTAL_FRAMES = 480;
export const KEYFRAME_INTERVAL = 24;
export const CHAPTER_COUNT = 5;
export const FRAMES_PER_CHAPTER = TOTAL_FRAMES / CHAPTER_COUNT; // 96 frames each

export class FlowEngine {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {(state: FlowFrameState) => void} onRender
   */
  constructor(canvas, onRender) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.onRender = onRender;

    this.width = 0;
    this.height = 0;
    this.dpr = 1;

    this.targetProgress = 0;
    this.currentProgress = 0;
    this.manualScrub = false;

    this.lastTimestamp = performance.now();
    this.fps = 60;
    this.rafId = null;

    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this._handleResize();
    window.addEventListener('resize', () => this._handleResize());
  }

  _handleResize() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(320, Math.floor(rect.width));
    this.height = Math.max(320, Math.floor(rect.height));

    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  /**
   * Update normalized scroll progress [0..1] across the Flow stage.
   * @param {number} progress
   */
  setScrollProgress(progress) {
    this.manualScrub = false;
    this.targetProgress = Math.max(0, Math.min(1, progress));
  }

  /**
   * Directly scrub to a specific frame index [0..TOTAL_FRAMES - 1].
   * @param {number} frameIndex
   */
  scrubToFrame(frameIndex) {
    this.manualScrub = true;
    const clamped = Math.max(0, Math.min(TOTAL_FRAMES - 1, frameIndex));
    this.targetProgress = clamped / (TOTAL_FRAMES - 1);
    if (this.reducedMotion) {
      this.currentProgress = this.targetProgress;
    }
  }

  start() {
    const tick = (now) => {
      const dt = Math.max(0.001, (now - this.lastTimestamp) / 1000);
      this.lastTimestamp = now;
      const instantFps = Math.min(120, 1 / dt);
      this.fps = this.fps * 0.9 + instantFps * 0.1;

      if (this.reducedMotion) {
        this.currentProgress = this.targetProgress;
      } else {
        // Spring-damped interpolation toward target scroll/scrub progress
        const diff = this.targetProgress - this.currentProgress;
        this.currentProgress += diff * Math.min(1, dt * 12);
        if (Math.abs(diff) < 0.0001) {
          this.currentProgress = this.targetProgress;
        }
      }

      const frameFloat = this.currentProgress * (TOTAL_FRAMES - 1);
      const frameIndex = Math.round(frameFloat);
      const isKeyframe = frameIndex % KEYFRAME_INTERVAL === 0;
      const chapterIndex = Math.min(
        CHAPTER_COUNT - 1,
        Math.floor((frameFloat / TOTAL_FRAMES) * CHAPTER_COUNT)
      );
      const chapterStartFrame = chapterIndex * FRAMES_PER_CHAPTER;
      const chapterProgress = Math.max(
        0,
        Math.min(1, (frameFloat - chapterStartFrame) / FRAMES_PER_CHAPTER)
      );

      this.onRender({
        ctx: this.ctx,
        width: this.width,
        height: this.height,
        time: now * 0.001,
        progress: this.currentProgress,
        frameFloat,
        frameIndex,
        isKeyframe,
        chapterIndex,
        chapterProgress,
        fps: Math.round(this.fps),
      });

      this.rafId = requestAnimationFrame(tick);
    };

    this.rafId = requestAnimationFrame(tick);
  }

  stop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}
