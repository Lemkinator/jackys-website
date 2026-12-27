export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds)) return '0:00';
  const total = Math.floor(seconds);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

// Paints the played portion of a range input in --color-accent. accent-color
// alone only recolors the thumb (Chrome) or gives an unstyleable fill
// (Firefox), so the two-tone track is built by hand here.
function paintRange(input: HTMLInputElement): void {
  const min = Number(input.min) || 0;
  const max = Number(input.max) || 1;
  const pct = max > min ? ((Number(input.value) - min) / (max - min)) * 100 : 0;
  const track = 'color-mix(in srgb, var(--color-on-media) 30%, transparent)';
  input.style.background = `linear-gradient(to right, var(--color-accent) ${pct}%, ${track} ${pct}%)`;
}

export function initAudioPlayers(selector = '[data-audio-player]'): void {
  const players = Array.from(document.querySelectorAll<HTMLElement>(selector));

  players.forEach((player) => {
    const audio = player.querySelector<HTMLAudioElement>('[data-audio-el]');
    const playBtn = player.querySelector<HTMLButtonElement>('[data-play-btn]');
    const iconPlay = player.querySelector<HTMLElement>('[data-icon-play]');
    const iconPause = player.querySelector<HTMLElement>('[data-icon-pause]');
    const time = player.querySelector<HTMLElement>('[data-time]');
    const timeline = player.querySelector<HTMLInputElement>('[data-timeline]');
    const volumeGroup = player.querySelector<HTMLElement>('[data-volume-group]');
    const volumeBtn = player.querySelector<HTMLButtonElement>('[data-volume-btn]');
    const iconVolumeHigh = player.querySelector<HTMLElement>('[data-icon-vol-high]');
    const iconVolumeLow = player.querySelector<HTMLElement>('[data-icon-vol-low]');
    const iconVolumeMute = player.querySelector<HTMLElement>('[data-icon-vol-mute]');
    const volumeSlider = player.querySelector<HTMLInputElement>('[data-volume-slider]');
    if (
      !audio ||
      !playBtn ||
      !iconPlay ||
      !iconPause ||
      !time ||
      !timeline ||
      !volumeGroup ||
      !volumeBtn ||
      !iconVolumeHigh ||
      !iconVolumeLow ||
      !iconVolumeMute ||
      !volumeSlider
    )
      return;

    function setPlayingIcon(playing: boolean): void {
      iconPlay!.hidden = playing;
      iconPause!.hidden = !playing;
      playBtn!.setAttribute('aria-label', playing ? 'Pause' : 'Abspielen');
    }

    function updateVolumeIcon(): void {
      const { muted, volume } = audio!;
      iconVolumeHigh!.hidden = muted || volume < 0.5;
      iconVolumeLow!.hidden = muted || volume >= 0.5;
      iconVolumeMute!.hidden = !muted;
      volumeBtn!.setAttribute('aria-label', muted ? 'Stummschaltung aufheben' : 'Stummschalten');
    }

    function expandVolume(): void {
      volumeGroup!.classList.add('is-expanded');
    }

    function collapseVolume(): void {
      volumeGroup!.classList.remove('is-expanded');
    }

    playBtn.addEventListener('click', () => {
      collapseVolume();
      if (audio!.paused) audio!.play().catch(() => {});
      else audio!.pause();
    });

    audio.addEventListener('play', () => {
      setPlayingIcon(true);
      // Single-playback: starting this track pauses every other one on the page.
      players.forEach((other) => {
        if (other === player) return;
        other.querySelector<HTMLAudioElement>('[data-audio-el]')?.pause();
      });
    });
    audio.addEventListener('pause', () => setPlayingIcon(false));
    audio.addEventListener('ended', () => setPlayingIcon(false));

    audio.addEventListener('loadedmetadata', () => {
      timeline.max = String(audio!.duration || 0);
      time.textContent = `${formatTime(audio!.currentTime)} / ${formatTime(audio!.duration)}`;
    });

    audio.addEventListener('timeupdate', () => {
      timeline.value = String(audio!.currentTime);
      paintRange(timeline);
      time.textContent = `${formatTime(audio!.currentTime)} / ${formatTime(audio!.duration)}`;
    });

    timeline.addEventListener('pointerdown', collapseVolume);
    timeline.addEventListener('input', () => {
      audio!.currentTime = Number(timeline.value);
      paintRange(timeline);
      time.textContent = `${formatTime(Number(timeline.value))} / ${formatTime(Number(timeline.max))}`;
    });

    // Opening the slider moves the button. On touch it therefore opens on click,
    // because a move between touch and click sends the click to the slider.
    let tapOpensSlider = false;
    volumeBtn.addEventListener('pointerdown', (event) => {
      tapOpensSlider = event.pointerType !== 'mouse' && !volumeGroup!.classList.contains('is-expanded');
    });
    volumeBtn.addEventListener('pointercancel', () => {
      tapOpensSlider = false;
    });

    volumeBtn.addEventListener('click', () => {
      if (tapOpensSlider) {
        tapOpensSlider = false;
        expandVolume();
        return;
      }
      audio!.muted = !audio!.muted;
      updateVolumeIcon();
    });

    volumeSlider.addEventListener('input', () => {
      audio!.volume = Number(volumeSlider.value);
      audio!.muted = audio!.volume === 0;
      updateVolumeIcon();
      paintRange(volumeSlider);
    });

    volumeGroup.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'mouse') expandVolume();
    });
    volumeGroup.addEventListener('pointerleave', (event) => {
      if (event.pointerType === 'mouse' && !volumeGroup!.matches(':focus-within')) collapseVolume();
    });
    volumeGroup.addEventListener('focusin', () => {
      if (volumeGroup!.querySelector(':focus-visible')) expandVolume();
    });
    volumeGroup.addEventListener('focusout', (event) => {
      if (volumeGroup!.contains(event.relatedTarget as Node | null)) return;
      if (!volumeGroup!.matches(':hover')) collapseVolume();
    });
    document.addEventListener('pointerdown', (event) => {
      if (!volumeGroup!.contains(event.target as Node)) collapseVolume();
    });

    paintRange(timeline);
    paintRange(volumeSlider);
    updateVolumeIcon();
  });
}
