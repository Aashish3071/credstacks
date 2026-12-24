import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Page, Questions } from "@/components/Chrome";
import { site } from "@/lib/site";
import { useBySlug, uses } from "@/lib/uses";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => uses.map((u) => ({ slug: u.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const u = useBySlug((await params).slug);
  if (!u) return {};
  return { title: `${u.title} | ${site.name}`, description: u.intro, alternates: { canonical: `/for/${u.slug}` } };
}

export default async function UsePage({ params }: Props) {
  const u = useBySlug((await params).slug);
  if (!u) notFound();
  const others = uses.filter((o) => o !== u);
  return (
    <Page current="/for">
      <main>
        <header className="intro in business-intro">
          <p className="crumb"><a href="/for">Businesses</a></p>
          <h1>{u.title}</h1>
          <p>{u.intro}</p>
          <a className="btn main" href="/signup">Make your first ad</a>
        </header>

        <section className="band" aria-labelledby="example">
          <div className="in">
            <h2 id="example">From one photo to three ads</h2>
            <p className="sub">An example for {u.business}, a sample business. These illustrative designs show how the same subject adapts to different placements.</p>
            <ul className="set">
              <li>
                <img src={`/home/${u.sample}/photo.jpg`} alt={u.photoAlt} width={810} height={1440} loading="lazy" />
                <b>The photo</b>
                <span>Where every ad starts</span>
              </li>
              {u.ads.map((a) => (
                <li key={a.file}>
                  <img src={`/home/${u.sample}/${a.file}.jpg`} alt={a.alt} width={810} height={{ story: 1440, feed: 1013, square: 810 }[a.file]} loading="lazy" />
                  <b>{a.caption.split(": ")[0]}</b>
                  <span>{a.caption.split(": ")[1]}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="in two-col business-section" aria-labelledby="ideas">
          <h2 id="ideas">What {u.name} promote</h2>
          <dl className="list">
            {u.ideas.map((i) => (
              <div key={i.title}><dt>{i.title}</dt><dd>{i.text}</dd></div>
            ))}
          </dl>
        </section>

        <section className="band" aria-labelledby="photos">
          <div className="in two-col business-section">
            <h2 id="photos">Photos that make good ads</h2>
            <ul className="ticks">{u.photos.map((p) => <li key={p}>{p}</li>)}</ul>
          </div>
        </section>

        <Questions items={u.faqs} />

        <section className="band" aria-labelledby="more">
          <div className="in">
            <h2 id="more">Other businesses</h2>
            <ul className="links-row">
              {others.map((o) => <li key={o.slug}><a className="more" href={`/for/${o.slug}`}>{o.title}</a></li>)}
            </ul>
          </div>
        </section>
      </main>
    </Page>
  );
}
