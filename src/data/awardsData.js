import { assetSrc } from '../utils/assetSrc';
import youngAchieverImg from '../assets/awards/young-achiever-award.jpg';
import timesDistrict1Img from '../assets/awards/times-realty-icons-district1.jpg';
import timesHillsideImg from '../assets/awards/times-realty-icons-hillside.jpeg';
import hmtvImg from '../assets/awards/hmtv.jpeg';
import bestDesignAptImg from '../assets/awards/best-design-apartment.jpg';
import upcomingVillaImg from '../assets/awards/upcomingultra-luxuryvilla.jpeg';
import emergingDevImg from '../assets/awards/emerging-developer.jpg';

const rawBuiltInAwards = [
  {
    id: 1,
    year: '2017',
    title: 'Young Achiever Award',
    recipient: 'Mr. Uttam Reddy',
    organization: 'Times Realty Icons 2018',
    image: youngAchieverImg,
  },
  {
    id: 2,
    year: '2017',
    title: 'Prestigious Award at Times Realty Icons',
    recipient: 'Northstar Homes, District 1',
    organization: 'Times Realty Icons',
    image: timesDistrict1Img,
  },
  {
    id: 3,
    year: '2017',
    title: 'Prestigious Award at Times Realty Icons',
    recipient: 'Northstar Homes Hillside',
    organization: 'Times Realty Icons',
    image: timesHillsideImg,
  },
  {
    id: 4,
    year: '2017',
    title: 'Best Award in Real Estate Category',
    recipient: 'Northstar Homes',
    organization: 'HMTV Business Excellence Awards',
    image: hmtvImg,
  },
  {
    id: 5,
    year: '2016',
    title: 'Best Design Apartment Project of the Year',
    recipient: 'Northstar Homes, District 1',
    organization: 'Project Recognition',
    image: bestDesignAptImg,
  },
  {
    id: 6,
    year: '2016',
    title: 'Upcoming Ultra Luxury Villa Project of the Year',
    recipient: 'Northstar Homes, Hillside',
    organization: 'Project Recognition',
    image: upcomingVillaImg,
  },
  {
    id: 7,
    year: '2015',
    title: 'Emerging Developers of the Year – Northstar Homes',
    recipient: 'Silicon India',
    organization: 'Silicon India',
    image: emergingDevImg,
  },
];

export const builtInAwards = rawBuiltInAwards.map((item) => ({
  ...item,
  image: assetSrc(item.image),
}));
