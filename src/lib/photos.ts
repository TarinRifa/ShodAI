// Photographs of real grocery shops and super shops in Bangladesh, from Wikimedia Commons.
// Each is resized (one cropped) for the web; the licence and author travel with it and are credited in the footer.
export type Photo = { src: string; place: string; author: string; licence: string; licenceUrl: string; page: string; position?: string };

const BY_SA_4 = 'https://creativecommons.org/licenses/by-sa/4.0/';

export const shopPhotos: Photo[] = [
  { src: '/photos/supermarket-bins.jpg', place: 'Lentils and rice, a supermarket in Dhaka', author: 'Kritzolina', licence: 'CC BY-SA 4.0', licenceUrl: BY_SA_4, page: 'https://commons.wikimedia.org/wiki/File:Supermarket_in_Dhaka,_November_2017_03.jpg' },
  { src: '/photos/corner-shop.jpg', place: 'A corner shop off Water Works Road, Dhaka', author: 'David Stanley', licence: 'CC BY 2.0', licenceUrl: 'https://creativecommons.org/licenses/by/2.0/', page: 'https://commons.wikimedia.org/wiki/File:Sundries_Merchant_(27708842611).jpg', position: '50% 40%' },
  { src: '/photos/super-shop-shelves.jpg', place: 'A super shop in Naga Bazar, Rajshahi', author: 'NagaBazarRajshahi', licence: 'CC BY-SA 4.0', licenceUrl: BY_SA_4, page: 'https://commons.wikimedia.org/wiki/File:Naga_bazar_shopping_centre.jpg' },
  { src: '/photos/supermarket-produce.jpg', place: 'Potatoes and onions, a supermarket in Dhaka', author: 'Kritzolina', licence: 'CC BY-SA 4.0', licenceUrl: BY_SA_4, page: 'https://commons.wikimedia.org/wiki/File:Supermarket_in_Dhaka,_November_2017_02.jpg' },
  { src: '/photos/grocery-shelves.jpg', place: 'A grocery shop in Khulna', author: 'TanvirSdq', licence: 'CC BY-SA 4.0', licenceUrl: BY_SA_4, page: 'https://commons.wikimedia.org/wiki/File:Grocery_shop_interior_with_packaged_dry_goods_Khulna.jpg' },
];

// One picture for each card in "Why we built ShodAI", in the same order as the cards (the Shwapno one is cropped).
export const purposePhotos: Photo[] = [
  { src: '/photos/purpose-bakery-shelf.jpg', place: 'Bread and cakes on a supermarket shelf in Dhaka', author: 'Kritzolina', licence: 'CC BY-SA 4.0', licenceUrl: BY_SA_4, page: 'https://commons.wikimedia.org/wiki/File:Supermarket_in_Dhaka,_November_2017_01.jpg' },
  { src: '/photos/purpose-sale-banners.jpg', place: 'A super shop produce section under sale banners', author: 'Justin Hafiz', licence: 'CC BY-SA 4.0', licenceUrl: BY_SA_4, page: 'https://commons.wikimedia.org/wiki/File:Super_shop.jpg' },
  { src: '/photos/purpose-shwapno.jpg', place: 'A Shwapno super shop with sale signs in Kushtia', author: 'ইমন', licence: 'CC0', licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/', page: 'https://commons.wikimedia.org/wiki/File:Shwapno_super_shop_and_Tasty_Treat_in_Police_Line_Kushtia.jpg' },
];
