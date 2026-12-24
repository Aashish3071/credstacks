import { guides } from "@/lib/guides";

export function GuideLinks({ current }: { current?: string }) {
  return (
    <section className="reading in">
      {current !== "index" && <h2>{current ? "Related guides" : "Practical guides to making ads"}</h2>}
      <div className="reading-list">
        {guides.filter(g => g.slug !== current).map(g => (
          <a key={g.slug} href={"/guides/" + g.slug}>
            <img loading="lazy" src={"/home/" + g.image + "/photo.jpg"} alt="" width="600" height="360" />
            <span>{g.category}</span>
            <h3>{g.title}</h3>
            <p>{g.description}</p>
          </a>
        ))}
      </div>
    </section>
  );
}
