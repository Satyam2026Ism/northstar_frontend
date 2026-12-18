import { notFound } from 'next/navigation';
import ProjectDetail from '../../../components/ProjectDetail';
import JsonLd from '../../../components/JsonLd';
import { projectsData } from '../../../data/projectsData';
import { buildNextPageSeo } from '../../../utils/nextSeo';

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(projectsData).map((id) => ({ id }));
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  if (!projectsData[id]) {
    return { title: 'Project Not Found | Northstar Homes' };
  }
  return buildNextPageSeo(`/project/${id}`).metadata;
}

export default async function ProjectPage({ params }) {
  const { id } = await params;
  if (!projectsData[id]) {
    notFound();
  }
  const seo = buildNextPageSeo(`/project/${id}`);

  return (
    <>
      <JsonLd data={seo.jsonLd} />
      <ProjectDetail key={id} projectId={id} />
    </>
  );
}
