import { assetSrc, HERO_VIDEO_URL } from '../utils/assetSrc';
import imgAllura from '../assets/projects/allura.webp';
import imgSpPalacio from '../assets/projects/sp-palacio.webp';
import imgSanctuary from '../assets/projects/sanctuary.webp';
import imgParkAvenue from '../assets/project_images/park-avenue/Copy_of_night_new_final.webp';
import imgGoldenValley from '../assets/projects/golden-valley2.webp';
import imgGvAerialPodium from '../assets/project_images/golden-valley/gv-aerial-podium.jpg';
import imgGvClubhouse from '../assets/project_images/golden-valley/gv-clubhouse.jpg';
import imgDistrict1 from '../assets/projects/district1.webp';
import imgAirportBoulevard from '../assets/projects/airport-boulevard.webp';
import imgHillside from '../assets/projects/hillside.webp';
import imgVeda from '../assets/projects/veda.webp';
import imgEdenGardens from '../assets/projects/eden-gardens.webp';
import imgLeela from '../assets/projects/leela.webp';
import imgAmgPlaza from '../assets/projects/amg-plaza.webp';
import imgGardenSuites from '../assets/projects/garden-suites.webp';
import imgHouse from '../assets/extracted_images/images/house-img.jpeg';
import imgHeaderside from '../assets/extracted_images/images/headerside.jpg';
import imgWeAlways from '../assets/extracted_images/images/we-always.jpg';
import imgHeroWatermark from '../assets/hero-image-watermark-removed.webp';
import imgBlog1 from '../assets/blogs/blog_1268.webp';
import imgBlog2 from '../assets/blogs/blog_1274.webp';
import imgBlog3 from '../assets/blogs/blog_1306.webp';
import imgBlog4 from '../assets/blogs/blog_1314.webp';

const rawGalleryMedia = [
  { id: 1, type: 'image', category: 'COMMERCIAL', src: imgAmgPlaza, title: 'AMG Plaza' },
  { id: 2, type: 'image', category: 'HIGHRISE', src: imgDistrict1, title: 'District 1' },
  { id: 3, type: 'image', category: 'HIGHRISE', src: imgSpPalacio, title: 'SP Palacio' },
  { id: 4, type: 'video', category: 'TOWNSHIP', src: HERO_VIDEO_URL, title: 'Eden Gardens Drone Tour' },
  { id: 5, type: 'image', category: 'VILLAS', src: imgAllura, title: 'Allura' },
  { id: 6, type: 'image', category: 'TOWNSHIP', src: imgSanctuary, title: 'Sanctuary' },
  { id: 7, type: 'image', category: 'HIGHRISE', src: imgParkAvenue, title: 'Park Avenue' },
  { id: 8, type: 'image', category: 'TOWNSHIP', src: imgGoldenValley, title: 'Golden Valley' },
  { id: 9, type: 'image', category: 'VILLAS', src: imgHillside, title: 'Hillside' },
  { id: 10, type: 'image', category: 'VILLAS', src: imgAirportBoulevard, title: 'Airport Boulevard' },
  { id: 11, type: 'image', category: 'INTERIORS', src: imgHouse, title: 'Signature Living' },
  { id: 12, type: 'image', category: 'INTERIORS', src: imgBlog1, title: 'Gourmet Kitchen' },
  { id: 13, type: 'image', category: 'INTERIORS', src: imgBlog2, title: 'Master Suite' },
  { id: 14, type: 'image', category: 'HIGHRISE', src: imgVeda, title: 'Veda' },
  { id: 15, type: 'image', category: 'HIGHRISE', src: imgEdenGardens, title: 'Eden Gardens' },
  { id: 16, type: 'image', category: 'HIGHRISE', src: imgLeela, title: 'Leela' },
  { id: 17, type: 'image', category: 'VILLAS', src: imgGardenSuites, title: 'Garden Suites' },
  { id: 18, type: 'image', category: 'AMENITIES', src: imgHeaderside, title: 'Clubhouse' },
  { id: 19, type: 'image', category: 'AMENITIES', src: imgWeAlways, title: 'Promenade' },
  { id: 20, type: 'image', category: 'TOWNSHIP', src: imgHeroWatermark, title: 'Master Plan' },
  { id: 21, type: 'image', category: 'INTERIORS', src: imgBlog3, title: 'Smart Spaces' },
  { id: 22, type: 'image', category: 'HIGHRISE', src: imgBlog4, title: 'Skyline Terrace' },
  { id: 23, type: 'image', category: 'AMENITIES', src: imgGvAerialPodium, title: 'Golden Valley Central Podium' },
  { id: 24, type: 'image', category: 'AMENITIES', src: imgGvClubhouse, title: 'Golden Valley Clubhouse' },
];

export const galleryMedia = rawGalleryMedia.map((item) => ({
  ...item,
  src: assetSrc(item.src),
}));

export const defaultCategories = ['VILLAS', 'HIGHRISE', 'TOWNSHIP', 'COMMERCIAL', 'INTERIORS', 'AMENITIES'];
