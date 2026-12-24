export const PROJECT_MEDIA_SECTION_OPTIONS = [
  { id: 'photo', label: 'Experience Photo (Photos Carousel)', shortLabel: 'Photo', accept: 'image' },
  { id: 'video', label: 'Walkthrough Video (YouTube / Link)', shortLabel: 'Video', accept: 'video' },
  { id: 'masterplan', label: 'Master Plan (Image / PDF)', shortLabel: 'Master Plan', accept: 'media' },
  { id: 'floorplan', label: 'Floor / Villa / Plot Plan (Image / PDF)', shortLabel: 'Floor Plan', accept: 'media' },
  { id: 'unitplan', label: 'Unit Plan (Image / PDF)', shortLabel: 'Unit Plan', accept: 'media' },
  { id: 'brochure', label: 'Project Brochure (PDF / Image)', shortLabel: 'Brochure', accept: 'media' },
];

export const PROJECT_MEDIA_SECTION_MAP = Object.fromEntries(
  PROJECT_MEDIA_SECTION_OPTIONS.map((item) => [item.id, item])
);

export function isPdfAsset(url = '', mimeType = '') {
  return mimeType === 'application/pdf' || /\.pdf(?:[?#]|$)/i.test(String(url || '').trim());
}

/**
 * Builds anchor props (`href`, `download`, `target`, `rel`) so same-origin PDFs,
 * Supabase Storage uploads, and external links download or open without losing
 * the active Northstar page tab.
 */
export function getDocumentDownloadProps(
  url = '',
  label = 'Brochure',
  isExternal = false,
  isPdf = false
) {
  const raw = String(url || '').trim();
  if (!raw || raw === '#') {
    return { href: '#', isOpenOnly: false };
  }

  const sanitizedBase =
    String(label || 'Brochure')
      .trim()
      .replace(/[\\/:*?"<>|]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim() || 'Brochure';

  let ext = '';
  try {
    const parsedForExt = new URL(raw, 'https://northstarhomes.in');
    const match = parsedForExt.pathname.match(/(\.[a-z0-9]{2,5})$/i);
    if (match) ext = match[1].toLowerCase();
  } catch {
    ext = '';
  }
  if (!ext && (isPdf || isPdfAsset(raw))) {
    ext = '.pdf';
  }
  const filename =
    ext && !sanitizedBase.toLowerCase().endsWith(ext) ? `${sanitizedBase}${ext}` : sanitizedBase;

  if (raw.startsWith('/')) {
    return {
      href: raw,
      download: filename,
      isOpenOnly: false,
    };
  }

  try {
    const parsed = new URL(raw);
    const isSupabasePublic =
      /\.supabase\.co$/i.test(parsed.hostname) &&
      parsed.pathname.includes('/storage/v1/object/public/');

    if (isSupabasePublic) {
      parsed.searchParams.set('download', filename);
      return {
        href: parsed.toString(),
        download: filename,
        target: '_blank',
        rel: 'noopener noreferrer',
        isOpenOnly: false,
      };
    }
  } catch {
    // Fall back to raw URL
  }

  const isExternalLinkOnly = Boolean(isExternal && !isPdf && !isPdfAsset(raw));
  return {
    href: raw,
    download: isExternalLinkOnly ? undefined : filename,
    target: '_blank',
    rel: 'noopener noreferrer',
    isOpenOnly: isExternalLinkOnly,
  };
}

export function extractYouTubeVideoId(rawInput) {
  const raw = String(rawInput || '').trim();
  if (!raw) return '';
  if (/^[A-Za-z0-9_-]{11}$/.test(raw)) return raw;
  try {
    const url = new URL(raw);
    const host = url.hostname.toLowerCase();
    if (host.includes('youtu.be')) {
      const candidate = url.pathname.replace(/^\/+/, '').split('/')[0];
      return /^[A-Za-z0-9_-]{11}$/.test(candidate) ? candidate : '';
    }
    if (host.includes('youtube.com')) {
      const v = url.searchParams.get('v') || '';
      if (/^[A-Za-z0-9_-]{11}$/.test(v)) return v;
      const parts = url.pathname.replace(/^\/+/, '').split('/');
      if (['embed', 'shorts', 'live'].includes(parts[0]) && /^[A-Za-z0-9_-]{11}$/.test(parts[1] || '')) {
        return parts[1];
      }
    }
  } catch {
    return '';
  }
  return '';
}

/**
 * Builds curated default photo carousel slides using explicit `photoSlides` when
 * defined, or each project's hero image plus distinct narrative gallery images.
 */
export function getDefaultProjectPhotoSlides(project) {
  if (!project) return [];
  if (Array.isArray(project.photoSlides) && project.photoSlides.length > 0) {
    return project.photoSlides;
  }

  const slides = [];
  const seenImages = new Set();

  if (project.heroImage) {
    seenImages.add(project.heroImage);
    slides.push({
      title: `${project.name} · Architectural Elevation`,
      caption:
        project.headerTitle ||
        project.tagline ||
        'Distinctive architectural presence crafted with enduring design values',
      image: project.heroImage,
    });
  }

  if (Array.isArray(project.narrative)) {
    for (const item of project.narrative) {
      if (!item?.image || seenImages.has(item.image)) continue;
      seenImages.add(item.image);
      slides.push({
        title: `${project.shortName || project.name} · ${item.tag || item.headline || 'Gallery Perspective'}`,
        caption: item.imageCaption || item.headline || project.location || '',
        image: item.image,
      });
    }
  }

  return slides;
}

/**
 * Extracts all built-in project Experience photos, videos, plans, and brochures
 * for the #admin Built-in delete/restore manager.
 */
export function getBuiltInProjectMediaItems(projectsMap) {
  const rows = [];
  const projects = Object.values(projectsMap || {}).sort((a, b) => a.name.localeCompare(b.name));

  for (const proj of projects) {
    const defaultPhotoSlides = getDefaultProjectPhotoSlides(proj);
    defaultPhotoSlides.forEach((slide, idx) => {
      rows.push({
        projectId: proj.id,
        section: 'photo',
        itemKey: `${proj.id}::photo::${idx}`,
        title: slide.title || `${proj.name} Photo ${idx + 1}`,
        badge: `${proj.name} · Photo`,
        meta: slide.caption || '',
        image: slide.image,
      });
    });

    if (proj.heroVideo) {
      rows.push({
        projectId: proj.id,
        section: 'video',
        itemKey: `${proj.id}::heroVideo`,
        title: `${proj.shortName || proj.name} Built-in Walkthrough Video`,
        badge: `${proj.name} · Video`,
        meta: 'Embedded MP4 walkthrough',
        image: proj.heroImage,
      });
    }

    if (proj.walkthroughVideoLink && proj.walkthroughVideoLink !== '#') {
      rows.push({
        projectId: proj.id,
        section: 'video',
        itemKey: `${proj.id}::walkthroughVideoLink`,
        title: `${proj.shortName || proj.name} Walkthrough Link`,
        badge: `${proj.name} · Video`,
        meta: proj.walkthroughVideoLink,
      });
    }

    if (proj.masterPlanImage) {
      rows.push({
        projectId: proj.id,
        section: 'masterplan',
        itemKey: `${proj.id}::masterPlanImage`,
        title: `${proj.shortName || proj.name} Master Plan`,
        badge: `${proj.name} · Master Plan`,
        meta: proj.masterPlanImage,
        image: isPdfAsset(proj.masterPlanImage) ? undefined : proj.masterPlanImage,
      });
    }

    if (proj.masterPlanLink && proj.masterPlanLink !== '#') {
      rows.push({
        projectId: proj.id,
        section: 'masterplan',
        itemKey: `${proj.id}::masterPlanLink`,
        title: `${proj.shortName || proj.name} External Master Plan Link`,
        badge: `${proj.name} · Master Plan`,
        meta: proj.masterPlanLink,
      });
    }

    if (Array.isArray(proj.floorPlanImages)) {
      proj.floorPlanImages.forEach((plan, idx) => {
        const isPdf = isPdfAsset(plan.url);
        rows.push({
          projectId: proj.id,
          section: 'floorplan',
          itemKey: `${proj.id}::floorplan::${idx}`,
          title: plan.label || `${proj.name} Floor Plan ${idx + 1}`,
          badge: `${proj.name} · Floor Plan`,
          meta: isPdf ? 'PDF document' : plan.url,
          image: isPdf ? undefined : plan.url,
        });
      });
    }

    if (Array.isArray(proj.unitPlanImages)) {
      proj.unitPlanImages.forEach((plan, idx) => {
        const isPdf = isPdfAsset(plan.url);
        rows.push({
          projectId: proj.id,
          section: 'unitplan',
          itemKey: `${proj.id}::unitplan::${idx}`,
          title: plan.label || `${proj.name} Unit Plan ${idx + 1}`,
          badge: `${proj.name} · Unit Plan`,
          meta: isPdf ? 'PDF document' : plan.url,
          image: isPdf ? undefined : plan.url,
        });
      });
    }

    if (proj.brochureUrl && proj.brochureUrl !== '#') {
      rows.push({
        projectId: proj.id,
        section: 'brochure',
        itemKey: `${proj.id}::brochure`,
        title: `${proj.shortName || proj.name} Official Brochure`,
        badge: `${proj.name} · Brochure`,
        meta: proj.brochureUrl,
      });
    }
  }

  return rows;
}

function mergeOrderedMedia(cmsEntries = [], builtInEntries = []) {
  const combined = [
    ...cmsEntries.map((entry, idx) => ({
      data: entry.data,
      order: Number.isFinite(Number(entry.sortOrder)) ? Number(entry.sortOrder) : 0,
      isBuiltIn: 0,
      tie: idx,
    })),
    ...builtInEntries.map((entry) => ({
      data: entry.data,
      order: Number.isFinite(Number(entry.order)) ? Number(entry.order) : 0,
      isBuiltIn: 1,
      tie: Number.isFinite(Number(entry.order)) ? Number(entry.order) : 0,
    })),
  ];
  combined.sort((a, b) => a.order - b.order || a.isBuiltIn - b.isBuiltIn || a.tie - b.tie);
  return combined.map((entry) => entry.data);
}

/**
 * Merges static project data with CMS project-media records and deleted built-in keys.
 */
export function buildEffectiveProject(project, cmsMediaItems = [], hiddenMediaKeys = new Set()) {
  const cmsBySection = {
    photo: [],
    video: [],
    masterplan: [],
    floorplan: [],
    unitplan: [],
    brochure: [],
  };

  for (const item of cmsMediaItems || []) {
    if (cmsBySection[item.section]) {
      cmsBySection[item.section].push(item);
    }
  }

  // 1. Experience Photos
  const defaultBuiltInPhotos = getDefaultProjectPhotoSlides(project);
  const visibleBuiltInPhotos = defaultBuiltInPhotos
    .map((data, idx) => ({ data, order: idx }))
    .filter(({ order }) => !hiddenMediaKeys.has(`${project.id}::photo::${order}`));
  const cmsPhotos = cmsBySection.photo.map((item) => ({
    sortOrder: item.sortOrder ?? 0,
    data: {
      title: item.title || `${project.name} · Gallery Photo`,
      caption: item.subtitle || project.location || '',
      image: item.url,
    },
  }));
  const resolvedPhotoSlides = mergeOrderedMedia(cmsPhotos, visibleBuiltInPhotos);

  // 2. Experience Videos
  const cmsVideos = cmsBySection.video.map((item) => ({
    sortOrder: item.sortOrder ?? 0,
    data: {
      label: item.title || `${project.shortName || project.name} Walkthrough`,
      caption: item.subtitle || '',
      url: item.url,
      youtubeId: item.youtubeId || extractYouTubeVideoId(item.url),
      isMp4: /\.mp4(?:[?#]|$)/i.test(item.url || ''),
      isCms: true,
    },
  }));
  const builtInVideos = [];
  if (project.heroVideo && !hiddenMediaKeys.has(`${project.id}::heroVideo`)) {
    builtInVideos.push({
      order: 0,
      data: {
        label: `${project.shortName || project.name} Video Walkthrough`,
        caption: 'Walkthrough video',
        url: project.heroVideo,
        poster: project.heroImage,
        youtubeId: '',
        isMp4: true,
      },
    });
  }
  const experienceVideos = mergeOrderedMedia(cmsVideos, builtInVideos);
  const builtInWalkthroughLink =
    project.walkthroughVideoLink &&
    project.walkthroughVideoLink !== '#' &&
    !hiddenMediaKeys.has(`${project.id}::walkthroughVideoLink`)
      ? project.walkthroughVideoLink
      : '';

  // 3. Master Plans
  const cmsMasterPlans = cmsBySection.masterplan.map((item) => ({
    sortOrder: item.sortOrder ?? 0,
    data: {
      label: item.title || `${project.shortName || project.name} Master Plan`,
      url: item.url,
      isPdf: isPdfAsset(item.url, item.mimeType),
      isExternal: item.mimeType === 'link/external',
    },
  }));
  const builtInMasterPlans = [];
  if (project.masterPlanImage && !hiddenMediaKeys.has(`${project.id}::masterPlanImage`)) {
    builtInMasterPlans.push({
      order: 0,
      data: {
        label: `${project.shortName || project.name} Official Master Plan`,
        url: project.masterPlanImage,
        isPdf: isPdfAsset(project.masterPlanImage),
        isExternal: false,
      },
    });
  }
  const masterPlans = mergeOrderedMedia(cmsMasterPlans, builtInMasterPlans);
  const builtInMasterPlanLink =
    project.masterPlanLink &&
    project.masterPlanLink !== '#' &&
    !hiddenMediaKeys.has(`${project.id}::masterPlanLink`)
      ? project.masterPlanLink
      : '';

  // 4. Floor / Plot / Villa Plans
  const cmsFloorPlans = cmsBySection.floorplan.map((item) => ({
    sortOrder: item.sortOrder ?? 0,
    data: {
      label: item.title || 'Floor Plan',
      url: item.url,
      isPdf: isPdfAsset(item.url, item.mimeType),
      isExternal: item.mimeType === 'link/external',
    },
  }));
  const visibleBuiltInFloorPlans = (project.floorPlanImages || [])
    .map((data, idx) => ({ data, order: idx }))
    .filter(({ order }) => !hiddenMediaKeys.has(`${project.id}::floorplan::${order}`));
  const floorPlanImages = mergeOrderedMedia(cmsFloorPlans, visibleBuiltInFloorPlans);

  // 5. Unit Plans
  const cmsUnitPlans = cmsBySection.unitplan.map((item) => ({
    sortOrder: item.sortOrder ?? 0,
    data: {
      label: item.title || 'Unit Plan',
      url: item.url,
      isPdf: isPdfAsset(item.url, item.mimeType),
      isExternal: item.mimeType === 'link/external',
    },
  }));
  const visibleBuiltInUnitPlans = (project.unitPlanImages || [])
    .map((data, idx) => ({ data, order: idx }))
    .filter(({ order }) => !hiddenMediaKeys.has(`${project.id}::unitplan::${order}`));
  const unitPlanImages = mergeOrderedMedia(cmsUnitPlans, visibleBuiltInUnitPlans);

  // 6. Brochures
  const cmsBrochures = cmsBySection.brochure.map((item) => ({
    sortOrder: item.sortOrder ?? 0,
    data: {
      label: item.title || `${project.shortName || project.name} Brochure`,
      url: item.url,
      isPdf: isPdfAsset(item.url, item.mimeType),
      isExternal: item.mimeType === 'link/external',
    },
  }));
  const builtInBrochures = [];
  if (
    project.brochureUrl &&
    project.brochureUrl !== '#' &&
    !hiddenMediaKeys.has(`${project.id}::brochure`)
  ) {
    builtInBrochures.push({
      order: 0,
      data: {
        label: `${project.shortName || project.name} Official Brochure`,
        url: project.brochureUrl,
        isPdf: isPdfAsset(project.brochureUrl),
        isExternal: false,
      },
    });
  }
  const brochureItems = mergeOrderedMedia(cmsBrochures, builtInBrochures);

  return {
    ...project,
    photoSlides: resolvedPhotoSlides,
    hasBuiltInPhotosSuppressed: defaultBuiltInPhotos.length > 0 && resolvedPhotoSlides.length === 0,
    experienceVideos,
    walkthroughVideoLink: builtInWalkthroughLink || '',
    masterPlanItems: masterPlans,
    masterPlanImage: masterPlans[0]?.url || '',
    masterPlanLink: builtInMasterPlanLink,
    floorPlanImages,
    unitPlanImages,
    brochureItems,
    brochureUrl: brochureItems[0]?.url || '',
  };
}
