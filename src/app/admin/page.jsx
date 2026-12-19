import GalleryAdmin from '../../components/GalleryAdmin';
import { buildNextPageSeo } from '../../utils/nextSeo';

const seo = buildNextPageSeo('/admin');
export const metadata = seo.metadata;

export default function AdminPage() {
  return <GalleryAdmin />;
}
