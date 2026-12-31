// Shared cover transition for opening a detail dialog from a card.
// Set this to false to disable the whole detail entrance animation.
export const COVER_TRANSITION_ENABLED = true;

const DURATION = 280;
const EASING = 'cubic-bezier(0.2, 0.8, 0.2, 1)';

let activeTransition = null;

export function motionAllowed() {
  return COVER_TRANSITION_ENABLED
    && document.documentElement.dataset.motion !== 'reduced'
    && typeof Element !== 'undefined'
    && typeof Element.prototype.animate === 'function';
}

export function captureCoverSource(sourceElement) {
  if (!motionAllowed() || !(sourceElement instanceof Element) || !sourceElement.isConnected) return null;

  const poster = sourceElement.querySelector('.poster-wrap');
  const image = poster?.querySelector('.poster-img');
  if (!poster) return null;
  if (image) {
    if (!image.complete || image.naturalWidth === 0) return null;
    // Non-portrait fallback covers are shown through the normal fade-in instead.
    const naturalAspect = image.naturalWidth / image.naturalHeight;
    if (Math.abs(naturalAspect - 2 / 3) > 0.04) return null;
  } else if (!poster.querySelector('.project-art')) {
    return null;
  }

  const rect = poster.getBoundingClientRect();
  if (rect.width < 2 || rect.height < 2) return null;
  return { poster, rect };
}

export function cancelCoverMorph() {
  if (!activeTransition) return;
  const transition = activeTransition;
  activeTransition = null;
  transition.stop();
}

export function startCoverMorph({ dialog, source, targetSelector = '.detail-cover-img' }) {
  cancelCoverMorph();
  if (!motionAllowed() || !source || !source.poster?.isConnected) return false;

  const target = dialog.querySelector(targetSelector);
  if (!target) return false;

  const targetRect = target.getBoundingClientRect();
  const sourceRect = source.rect;
  if (targetRect.width < 2 || targetRect.height < 2) return false;
  if (targetRect.bottom <= 0 || targetRect.top >= window.innerHeight) return false;

  const sourceAspect = sourceRect.width / sourceRect.height;
  const targetAspect = targetRect.width / targetRect.height;
  if (Math.abs(sourceAspect - targetAspect) > 0.04) return false;

  const clone = source.poster.cloneNode(true);
  clone.querySelectorAll('.poster-trophy').forEach(node => node.remove());
  clone.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
  clone.classList.add('cover-morph');
  clone.setAttribute('aria-hidden', 'true');
  clone.style.left = `${targetRect.left}px`;
  clone.style.top = `${targetRect.top}px`;
  clone.style.width = `${targetRect.width}px`;
  clone.style.height = `${targetRect.height}px`;
  const cloneImage = clone.querySelector('.poster-img');
  if (cloneImage) cloneImage.loading = 'eager';
  dialog.appendChild(clone);
  dialog.classList.add('is-cover-opening');

  const dx = sourceRect.left - targetRect.left;
  const dy = sourceRect.top - targetRect.top;
  const scale = sourceRect.width / targetRect.width;

  let settled = false;
  const finish = () => {
    if (settled) return;
    settled = true;
    clone.remove();
    dialog.classList.remove('is-cover-opening');
    if (activeTransition === transition) activeTransition = null;
  };
  const transition = {
    stop() {
      if (settled) return;
      animation.cancel();
      finish();
    }
  };
  const animation = clone.animate(
    [
      { transform: `translate(${dx}px, ${dy}px) scale(${scale})` },
      { transform: 'translate(0px, 0px) scale(1)' }
    ],
    { duration: DURATION, easing: EASING, fill: 'both' }
  );
  animation.addEventListener('finish', finish, { once: true });
  animation.addEventListener('cancel', finish, { once: true });
  activeTransition = transition;
  return true;
}
