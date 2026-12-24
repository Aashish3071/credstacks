import { notFound } from "next/navigation";
import { Page } from "@/components/Chrome";
import { GuideLinks } from "@/components/GuideLinks";
import { guides } from "@/lib/guides";
import { site } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => guides.map(({ slug }) => ({ slug }));

function findGuide(slug: string) {
  return guides.find(g => g.slug === slug) ?? notFound();
}

export async function generateMetadata({ params }: Props) {
  const g = findGuide((await params).slug);
  return {
    title: g.title + " | " + site.name, description: g.description,
    alternates: { canonical: "/guides/" + g.slug },
    openGraph: { type: "article", title: g.title, description: g.description, images: ["/home/" + g.image + "/feed.jpg"] },
  };
}

export default async function Guide({ params }: Props) {
  const g = findGuide((await params).slug);
  const article = {
    "@context": "https://schema.org", "@type": "Article",
    headline: g.title, description: g.description, mainEntityOfPage: site.url + "/guides/" + g.slug,
    image: site.url + "/home/" + g.image + "/feed.jpg",
    author: { "@type": "Organization", name: site.name, url: site.url },
  };
  return <Page current="/guides">
    <main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(article).replace(/</g, "\\u003c") }} />
      <article className="lesson in">
        <div className="prose">
          <a href="/guides" className="more">All guides</a> / {g.category}
          <h1>{g.title}</h1>
          {g.sections.map(([heading, body]) => <section key={heading}><h2>{heading}</h2><p>{body}</p></section>)}
          <a className="btn main" href="/studio">Try it in the Studio</a>
        </div>
        <figure><img src={"/home/" + g.image + "/feed.jpg"} width={800} height={1000} alt={"Example feed ad for " + ({ bag: "Maru Leather gift wrapping", car: "Northlane Motors’ seven-seat vehicle", cafe: "Ground Floor Café’s opening" } as Record<string,string>)[g.image]} /><figcaption>Sample campaign · 4:5 feed</figcaption></figure>
      </article>
      <GuideLinks current={g.slug} />
    </main>
  </Page>;
}
