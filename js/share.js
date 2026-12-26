/**
 * The share row under a post. Without this script the row still works: the
 * image is a plain download link and the link button stays hidden.
 */
(() => {
  const row = document.querySelector('.share');
  if (!row) return;

  const link = row.querySelector('.share__link');
  const story = row.querySelector('.share__story');
  const status = row.querySelector('.share__status');
  const { url, title } = row.dataset;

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

  link.hidden = false;
  link.addEventListener('click', async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
      }
    }
    say((await copy()) ? 'Link copied.' : url);
  });

  // Phones hand the image to the share sheet, where Instagram is listed.
  // Everything else keeps the plain download.
  const probe = new File([''], 'story.jpg', { type: 'image/jpeg' });
  const touch = matchMedia('(pointer: coarse)').matches;
  if (!touch || !navigator.canShare || !navigator.canShare({ files: [probe] })) return;

  // Fetched as the finger lands: the share sheet only opens shortly after a
  // tap, so the image should be on its way before the click arrives.
  let file;
  const load = () =>
    (file ??= fetch(story.href)
      .then((response) => {
        if (!response.ok) throw new Error(response.status);
        return response.blob();
      })
      .then((blob) => new File([blob], story.download, { type: 'image/jpeg' }))
      .catch((error) => {
        file = undefined;
        throw error;
      }));
  story.addEventListener('pointerdown', () => load().catch(() => {}));

  story.addEventListener('click', async (event) => {
    event.preventDefault();
    // Instagram drops links that come with an image, so the link travels on
    // the clipboard, ready for a Link sticker.
    copy().then((ok) => {
      if (ok) say('Link copied. In your Story, add a Link sticker and paste it.');
    });
    try {
      await navigator.share({ files: [await load()] });
    } catch (error) {
      if (error.name !== 'AbortError') location.href = story.href;
    }
  });
})();
