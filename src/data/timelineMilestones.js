import { assetSrc } from '../utils/assetSrc';
import imgVeda from '../assets/projects/veda.webp';
import imgGardenSuites from '../assets/projects/garden-suites.webp';
import imgEdenGardens from '../assets/projects/eden-gardens.webp';
import imgAmgPlaza from '../assets/projects/amg-plaza.webp';
import imgDistrict1 from '../assets/projects/district1.webp';
import imgAirport from '../assets/projects/airport-boulevard.webp';
import imgAllura from '../assets/projects/allura.webp';
import imgParkAve from '../assets/project_images/park-avenue/Copy_of_night_new_final.webp';
import imgPalacio from '../assets/projects/sp-palacio.webp';
import imgSanctuary from '../assets/projects/sanctuary.webp';
import imgGoldenValley from '../assets/projects/golden-valley2.webp';

// Built-in Northstar Homes milestone years (merged with CMS milestones at runtime)
const rawBuiltInMilestones = [
  {
    year: '2012',
    italicTitle: 'A Foundation Built on Trust',
    description:
      'Northstar Homes was founded with a clear vision to develop communities with integrity, superior craftsmanship, and customer trust. Marking our inaugural step, Veda established our architectural standards.',
    image: imgVeda,
    projectHref: '#project/veda',
  },
  {
    year: '2013',
    italicTitle: 'Boutique Living Redefined',
    description:
      'Expanding our footprint with Garden Suites — an exclusive boutique residential enclave setting new benchmarks for open-plan layouts, natural ventilation, and landscaped privacy.',
    image: imgGardenSuites,
    projectHref: '#project/garden-suites',
  },
  {
    year: '2014',
    italicTitle: 'Expanding Coastal Horizons',
    description:
      'Northstar broadened its horizons across Andhra Pradesh with Eden Gardens in Visakhapatnam, introducing curated gated community living to a discerning coastal audience.',
    image: imgEdenGardens,
    projectHref: '#project/eden-gardens',
  },
  {
    year: '2015',
    italicTitle: 'Design Innovation & Quality',
    description:
      'Delivery of AMG Plaza commercial hub alongside national recognition — awarded "Best Brand in Design Innovation, Quality & Service" by Silicon India.',
    image: imgAmgPlaza,
    projectHref: '#project/amg-plaza',
  },
  {
    year: '2016',
    italicTitle: 'Triple Excellence Recognition',
    description:
      'A landmark year delivering District 1 and the iconic Hillside ultra-luxury villa project. Honoured as Emerging Developer of the Year and Best in Ultra Luxury Villas.',
    image: imgDistrict1,
    projectHref: '#project/district-1',
  },
  {
    year: '2017',
    italicTitle: 'Pinnacle of Villa Planning',
    description:
      'Launch of Airport Boulevard near Hyderabad International Airport, acclaimed with prestigious Times Realty Icon awards for best concept and design distinction.',
    image: imgAirport,
    projectHref: '#project/airport-boulevard',
  },
  {
    year: '2019',
    italicTitle: 'Modern Villa Architecture',
    description:
      'Unveiling Allura, premier luxury villas featuring rare dual-road access, pushing the envelope in gated infrastructure and sustainable community spaces.',
    image: imgAllura,
    projectHref: '#project/allura',
  },
  {
    year: '2020',
    italicTitle: 'Nature-Centric Central Parks',
    description:
      'Consolidating our footprint in Vizag with Park Avenue — a harmonious enclave designed around central greenery, Vaastu-led orientation, and comprehensive lifestyle amenities.',
    image: imgParkAve,
    projectHref: '#project/park-avenue',
  },
  {
    year: '2022',
    italicTitle: 'Grandeur in Abids',
    description:
      'Crafting SP Palacio — contemporary luxury apartments designed for breathable living, community spaces, and timeless urban elegance in the heart of Hyderabad.',
    image: imgPalacio,
    projectHref: '#project/sp-palacio',
  },
  {
    year: '2023',
    italicTitle: 'Nature-Led Villa Communities',
    description:
      'Launching Sanctuary along the Srisailam Highway corridor, offering crafted villa plots set amidst nature, awarded Premium Residential Project of the Year.',
    image: imgSanctuary,
    projectHref: '#project/sanctuary',
  },
  {
    year: '2024',
    italicTitle: 'The Next Era of Communities',
    description:
      'Continuing the enduring legacy with Golden Valley, delivering master-planned open plots with contemporary infrastructure, broad avenues, and lasting value.',
    image: imgGoldenValley,
    projectHref: '#project/golden-valley',
  },
];

export const builtInMilestones = rawBuiltInMilestones.map((milestone) => ({
  ...milestone,
  image: assetSrc(milestone.image),
  projectHref: milestone.projectHref?.startsWith('#project/')
    ? `/${milestone.projectHref.slice(1)}`
    : milestone.projectHref,
}));
