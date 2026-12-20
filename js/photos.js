// Real product photos. Free licence CC BY 2.0 (credit the author), found through the Open Images Dataset (Google), first published on Flickr.
// Each photo was cropped and its light adjusted for the app (tools/photos/make_photos.py). They show a similar product: the box in the machine can be another brand.
const BY2 = { lic: 'CC BY 2.0', licUrl: 'https://creativecommons.org/licenses/by/2.0/' };
export const PHOTO = {
  para:    { by: 'Joakim Jardenberg', title: 'Untitled', url: 'https://www.flickr.com/photos/jocke66/6802882674/' },
  plaster: { by: 'Medisave UK', title: 'Boxed Plasters', url: 'https://www.flickr.com/photos/107621760@N03/10668582015' },
  sun:     { by: 'Apotek Hjartat', title: 'Apolosophy solcreme ansikte spf 50', url: 'https://www.flickr.com/photos/apotekhjartat/8706605539' },
  gel:     { by: 'Charlotta Wasteson', title: 'Skolmat', url: 'https://www.flickr.com/photos/wastes/13286478173' },
  thermo:  { by: 'Rosmarie Voegtli', title: 'tools collection', url: 'https://www.flickr.com/photos/rvoegtli/5856864279' },
  vitc:    { by: 'Colin Dunn', title: 'Vitamin Packaging', url: 'https://www.flickr.com/photos/colindunn/4397922409' },
  aloe:    { by: 'el cajon yacht club', title: 'Aloe Vera', url: 'https://www.flickr.com/photos/el_cajon_yacht_club/19142609689' },
  multi:   { by: 'Lindsey Turner', title: 'Day 51: Vitamin E', url: 'https://www.flickr.com/photos/theogeo/3296174029' }
};
for (const [k, p] of Object.entries(PHOTO)) Object.assign(p, BY2, { src: `img/products/${k}.webp`, small: `img/products/${k}-s.webp` });
// Order of the home rail: the products we can show in a real photo
export const PHOTO_RAIL = ['para', 'plaster', 'sun', 'vitc', 'gel', 'thermo', 'aloe', 'multi'];
