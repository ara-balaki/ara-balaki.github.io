/**
 * The share card under a post. The card opens and closes on its own (it is a
 * popover) and its image is a plain download, so this only adds what needs a
 * script: copying the link and, on phones, the system share sheet.
 */
(() => {
  const card = document.querySelector('.share__card');
  if (!card) return;

  const image = card.querySelector('.share__image');
  const link = card.querySelector('.share__link');
  const status = card.querySelector('.share__status');
  const { url, title } = card.dataset;
  const touch = matchMedia('(pointer: coarse)').matches;

  const say = (message) => {
    status.textContent = message;
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      return true;
    } catch {
      return false;
    }
  };

  const sheet = touch && Boolean(navigator.share);
  if (sheet) link.textContent = 'Share link';
  link.hidden = false;
  link.addEventListener('click', async () => {
    if (sheet) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
      }
    }
    say((await copy()) ? 'Link copied.' : url);
  });

  // A download is right for a computer. On a phone it lands in Files, or
  // nowhere inside another app's browser, so phones get the share sheet.
  if (!touch) {
    card.addEventListener('toggle', () => say(''));
    return;
  }

  const HOLD = 'Press and hold the image to save it.';
  const probe = new File([''], 'story.jpg', { type: 'image/jpeg' });
  const canShareImage = Boolean(navigator.canShare && navigator.canShare({ files: [probe] }));
  if (canShareImage) image.textContent = 'Share image';

  // Fetched when the card opens: the share sheet only opens straight after a
  // tap, so the image has to be ready before "Share image" is pressed.
  let file;
  const load = async () => {
    const response = await fetch(image.href);
    if (!response.ok) throw new Error(response.status);
    return new File([await response.blob()], image.download, { type: 'image/jpeg' });
  };
  card.addEventListener('toggle', (event) => {
    say('');
    if (event.newState !== 'open' || !canShareImage || file) return;
    file = load();
    file.catch(() => {
      file = undefined;
    });
  });

  image.addEventListener('click', async (event) => {
    event.preventDefault();
    if (!canShareImage) {
      say(HOLD);
      return;
    }
    // Instagram drops a link sent with an image, so the link travels on the
    // clipboard, ready for a Link sticker.
    copy().then((ok) => {
      if (ok) say('Link copied too. Paste it into a Link sticker in your Story.');
    });
    try {
      await navigator.share({ files: [await (file ??= load())] });
    } catch (error) {
      if (error.name !== 'AbortError') say(HOLD);
    }
  });
})();
