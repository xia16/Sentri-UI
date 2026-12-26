// One continuous timeline across the brief's individually recorded passages.
class BriefTransport {
  constructor(onChange) {
    this.notify = () => onChange?.(this);
    this.chapters = [];
    this.starts = [];
    this.index = this.duration = this.request = 0;
    this.playing = this.ended = this.error = false;
    const a = this.media = new Audio();
    a.preload = 'auto';
    a.onloadedmetadata = () => {
      if (!a.readyState || this.pending == null) return;
      if (this.pending) a.currentTime = this.pending;
      this.pending = null;
      this.notify();
    };
    a.ontimeupdate = () => { if (this.playing && !a.seeking) this.notify(); };
    a.onended = () => { if (this.playing && a.ended) this.next(); };
    a.onpause = () => { if (this.playing && a.paused && !a.ended && a.readyState) this.pause(); };
    a.onerror = () => { if (a.error && a.hasAttribute('src')) this.fail(); };
  }

  load(chapters, narration, lengths) {
    this.chapters = chapters;
    this.narration = narration;
    this.duration = 0;
    this.starts = chapters.map(({text}) => {
      const start = this.duration;
      this.duration += Number(lengths[text]) || 0;
      return start;
    });
    this.reset();
  }

  get time() {
    if (this.ended) return this.duration;
    const t = (this.starts[this.index] || 0) + (this.pending ?? this.media.currentTime);
    return Math.min(t, this.starts[this.index + 1] ?? this.duration);
  }

  reset() {
    this.playing = false;
    this.cue(0, 0, true);
  }

  cue(index, offset, reload = false) {
    const a = this.media;
    const change = reload || this.error || this.index !== index;
    this.index = index;
    this.ended = this.error = false;
    if (change) {
      ++this.request;
      a.pause();
      this.pending = offset;
      const src = this.narration?.[this.chapters[index]?.text];
      if (!src) {
        a.removeAttribute('src');
        a.load();
        return this.fail();
      }
      // load() cancels pending events from the old source and resets playbackRate.
      a.defaultPlaybackRate = a.playbackRate;
      a.src = src;
      a.load();
    } else if (a.readyState) {
      a.currentTime = offset;
    } else {
      this.pending = offset;
    }
    if (this.playing && a.paused) this.play();
    else this.notify();
  }

  play() {
    if (this.ended || this.error) this.reset();
    if (this.error || this.playing && !this.media.paused) return;
    const request = ++this.request;
    this.playing = true;
    this.media.play().catch(() => { if (request === this.request) this.fail(); });
    this.notify();
  }
  pause() {
    ++this.request;
    this.playing = false;
    this.media.pause();
    this.notify();
  }
  toggle() { if (this.playing) this.pause(); else this.play(); }
  fail() { this.error = 'Audio unavailable. You can still read the brief.'; this.pause(); }
  seek(seconds) {
    if (!Number.isFinite(seconds) || !this.duration) return;
    if (seconds >= this.duration) {
      this.ended = true;
      this.index = this.chapters.length - 1;
      this.pause();
      return;
    }
    const index = this.starts.findLastIndex(t => t <= Math.max(0, seconds));
    this.cue(index, Math.max(0, seconds - this.starts[index]), this.ended);
  }
  jump(index) { this.seek(this.starts[Math.max(0, index)] ?? this.duration); }
  previous() { this.jump(this.index - 1); }
  next() { this.jump(this.index + 1); }
}
