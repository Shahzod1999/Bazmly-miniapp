// YouTube havolasidan video ID (youtu.be/ID, youtube.com/watch?v=ID, /embed/ID, /shorts/ID). Boshqa havola bo'lsa null.
export function youtubeId(url: string | null | undefined): string | null {
  if (!url) return null;
  const m = url.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/))([\w-]{11})/);
  return m ? m[1] : null;
}

export const youtubeThumb = (id: string) => `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`;

/** To'liq ekranda o'ynatish uchun: foydalanuvchi bosgani uchun ovozi bilan avtomatik boshlanadi */
export const youtubeEmbed = (id: string) =>
  `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0&modestbranding=1`;
