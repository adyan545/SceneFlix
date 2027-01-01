// Looks up a picture for a new folder: series (TVmaze), anime (Jikan), movies and others (Wikipedia).
const get = async (url) => (await fetch(url, { signal: AbortSignal.timeout(7000) })).json();
const same = (a, b) => String(a).toLowerCase().includes(String(b).toLowerCase().trim());

async function wiki(query) {
  const d = await get(`https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(query)}&gsrlimit=1&prop=pageimages&piprop=thumbnail&pithumbsize=500&pilicense=any&format=json&origin=*`);
  return Object.values(d.query?.pages || {})[0]?.thumbnail?.source || '';
}

export default async function findPoster(name, { catName = '', showName = '' } = {}) {
  if (!name.trim() || /pack|scene|parallel|edit|clip/i.test(name)) return '';
  try {
    const q = encodeURIComponent(name.trim());
    if (/anime/i.test(catName)) {
      const d = await get(`https://api.jikan.moe/v4/${showName ? 'characters' : 'anime'}?limit=1&q=${q}`);
      const img = d.data?.[0]?.images?.jpg;
      if (img) return img.large_image_url || img.image_url;
    } else if (/series|web|show|tv/i.test(catName)) {
      if (showName) {
        const shows = await get(`https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(showName)}&embed=cast`);
        const hit = shows._embedded?.cast?.find((c) => same(c.character.name, name));
        const img = hit?.character.image || hit?.person.image;
        if (img) return img.medium;
      } else {
        const show = await get(`https://api.tvmaze.com/singlesearch/shows?q=${q}`);
        if (show.image) return show.image.medium;
      }
    }
    return await wiki(showName ? `${name} ${showName} character` : /movie|film/i.test(catName) ? `${name} film` : name);
  } catch {
    try { return await wiki(name); } catch { return ''; }
  }
}
