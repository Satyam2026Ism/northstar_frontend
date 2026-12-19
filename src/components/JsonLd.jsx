export default function JsonLd({ data }) {
  if (!data) return null;
  return (
    <script
      id="nsh-jsonld"
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
