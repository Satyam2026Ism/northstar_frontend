// Curated homeowner reviews and verified YouTube testimonial videos

export const writtenReviews = [
  {
    type: 'quote',
    quote: 'Beautiful apartments inside, the design is unique and has many balconies that make it very fresh and lots of light...',
    name: 'Liz',
    project: 'District 1',
  },
  {
    type: 'quote',
    quote: 'Best place to live in ! Security, greenery and ambience are par excellent!',
    name: 'Gandhi',
    project: 'Hillside',
  },
  {
    type: 'quote',
    quote: 'Beautiful gated residential society. Location excellent. Quality of construction is very good. Neatly designed villas with landscaping.',
    name: 'Pari',
    project: 'Allura',
  },
  {
    type: 'quote',
    quote: 'Love living here, watching Kailash Giri from kitchen, dinning as well as bedrooms…',
    name: 'Madhu',
    project: 'Eden Garden',
  },
  {
    type: 'quote',
    quote: "It's a good community with all the necessary facilities…",
    name: 'Likith',
    project: 'Eden Garden',
  },
  {
    type: 'quote',
    quote: 'Serenity and quiet. A well made gated villa community. Ideal for retired folks.',
    name: 'Gerard',
    project: 'Airport Boulevard',
  },
  {
    type: 'quote',
    quote: 'A very serene and well designed layout',
    name: 'Suvamoy',
    project: 'Sanctuary',
  },
  {
    type: 'quote',
    quote: 'It features a clean, modern design with great street visibility, easy accessibility, and convenient parking spaces.',
    name: 'Bharath',
    project: 'AMG Plaza',
  },
  {
    type: 'quote',
    quote: 'One of the best residential apartment buildings in Secunderabad.',
    name: 'Naresh',
    project: 'The Leela',
  },
];

// Home Page Grid: 8 verified video testimonials + all 9 homeowner reviews
export const homeTestimonials = [
  // Row 1
  { type: 'video', id: 'dbDrWb69YVw', name: 'Mr. Hari Prasad', project: 'Eden Garden', caption: 'Watch Testimonial' },
  writtenReviews[0],
  { type: 'video', id: '5_WoLtNDpz4', name: 'Mr. Sasikanth & Family', project: 'District 1', caption: 'Watch Testimonial' },
  writtenReviews[1],

  // Row 2
  writtenReviews[2],
  { type: 'video', id: 'vKmZBlkrj_0', name: 'Mr. Anmol', project: 'District 1', caption: 'Watch Testimonial' },
  writtenReviews[3],
  { type: 'video', id: 'FKe_OYnkQdE', name: 'Mr. & Mrs. Dilip Nayak', project: 'District 1', caption: 'Watch Testimonial' },

  // Row 3
  { type: 'video', id: 'UISa8o4F6JI', name: 'Mr. Sharath', project: 'District 1', caption: 'Watch Testimonial' },
  writtenReviews[4],
  { type: 'video', id: '9Q7ii8I5bC8', name: 'Mr. Mohan', project: 'AMG Plaza', caption: 'Watch Testimonial' },
  writtenReviews[5],

  // Row 4
  writtenReviews[6],
  { type: 'video', id: 'UZBNu3Rx2RQ', name: 'Mr. Ravi Kishore', project: 'District 1', caption: 'Watch Testimonial' },
  writtenReviews[7],
  { type: 'video', id: '1tioxCia_tg', name: 'Dr. Mathur', project: 'Garden Suites', caption: 'Watch Testimonial' },

  // Row 5 (featured full-width closing review)
  { ...writtenReviews[8], spanClass: 'sm:col-span-2 lg:col-span-4' },
];

// Company Page Grid: 13 authentic videos + all 9 homeowner reviews
export const companyTestimonials = [
  // Row 1
  { type: 'video', id: '1tioxCia_tg', name: 'Dr. Mathur', project: 'Garden Suites', caption: 'Watch Testimonial' },
  writtenReviews[0],
  { type: 'video', id: 'FKe_OYnkQdE', name: 'Mr. & Mrs. Dilip Nayak', project: 'District 1', caption: 'Watch Testimonial' },
  writtenReviews[1],

  // Row 2
  writtenReviews[2],
  { type: 'video', id: '5_WoLtNDpz4', name: 'Mr. Sasikanth & Family', project: 'District 1', caption: 'Watch Testimonial' },
  writtenReviews[3],
  { type: 'video', id: 'JZGHM_--MUo', name: 'Mr. Manda Vishwa Kumar', project: 'Hillside', caption: 'Watch Testimonial' },

  // Row 3
  { type: 'video', id: 'VfGoMCO_7pY', name: 'Mr. Shravan Kumar', project: 'Hillside', caption: 'Watch Testimonial' },
  writtenReviews[4],
  { type: 'video', id: 'cjoz_eESxWU', name: 'Mr. Avinash', project: 'Hillside', caption: 'Watch Testimonial' },
  writtenReviews[5],

  // Row 4
  writtenReviews[6],
  { type: 'video', id: 'Hb1kTRisg1M', name: 'Dr. Venugopal Kulkarni', project: 'Hillside', caption: 'Watch Testimonial' },
  writtenReviews[7],
  { type: 'video', id: 'dbDrWb69YVw', name: 'Mr. Hari Prasad', project: 'Eden Garden', caption: 'Watch Testimonial' },

  // Row 5
  { type: 'video', id: '0EIa0DBWzhs', name: 'Homeowner Story', project: 'Northstar Homes', caption: 'Watch Testimonial' },
  writtenReviews[8],
  { type: 'video', id: 'YTfDS-I4Aiw', name: 'Park Avenue Resident', project: 'Park Avenue', caption: 'Watch Testimonial' },
  { type: 'video', id: '2AIT4t0M0kE', name: 'Allura Resident', project: 'Allura', caption: 'Watch Testimonial' },

  // Row 6 (2 wide cards spanning cleanly across the 4-col grid)
  { type: 'video', id: 'dUbepaBZnqw', name: 'Allura Villas Showcase', project: 'Allura', caption: 'Watch Testimonial', spanClass: 'lg:col-span-2 aspect-[16/9] lg:aspect-[2/1]' },
  { type: 'video', id: 'bKjdmNlv8q4', name: 'Mr. Kamalkanth Sukla', project: 'Airport Boulevard', caption: 'Watch Testimonial', spanClass: 'lg:col-span-2 aspect-[16/9] lg:aspect-[2/1]' },
];

export function getBuiltInTestimonialKey(item) {
  if (!item) return '';
  if (item.type === 'video') {
    return `video:${item.id}`;
  }
  return `quote:${item.name || ''}:${item.project || ''}`;
}

export const builtInAllTestimonials = (() => {
  const seen = new Set();
  const list = [];
  for (const item of [...homeTestimonials, ...companyTestimonials]) {
    const key = getBuiltInTestimonialKey(item);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    list.push({ ...item, builtInKey: key });
  }
  return list;
})();
