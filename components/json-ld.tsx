/** Data terstruktur schema.org, dirender di server. `<` di-escape supaya tidak bisa menutup tag script. */
export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
