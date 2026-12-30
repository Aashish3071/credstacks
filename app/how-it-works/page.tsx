import { Page } from "@/components/Chrome";

export const metadata = {
  title: "How to create an image or video ad | Credstacks",
  description: "Follow a product photo from upload to export. Choose an ad goal, adjust the headline and preview three social formats in Credstacks Studio.",
  alternates: { canonical: "/how-it-works" },
};

const steps = [
  ["Start with your product", "In Studio, choose Static ad and import a product link, upload a photo or write a prompt. For this bag, use a photo that shows the handles and stitching.", "photo", "Original handbag photo"],
  ["Describe your campaign", "For a gifting campaign, ask for a tan leather handbag beside a handwritten card in warm morning light. Include gift wrapping only if the shop offers it.", "feed", "Gift campaign for the bag in a portrait feed layout"],
  ["Generate your ad", "Use your prompt or choose one of three concepts. Check the credit cost before generating. For product videos or UGC, review the storyboard and script first.", "story", "Vertical Story layout featuring the handbag"],
  ["Review and download", "Open your design in My ads. Check the text, crop and call to action in each size. Download a PNG for a still image or an MP4 for video, then upload the file to your chosen platform.", "square", "Square ad for the same bag with a different offer"],
];

export default function Walkthrough() {
  return <Page current="/how-it-works">
    <main className="walk in">
      <header><span className="eyeline">How it works</span><h1>From product photo to finished ad</h1>
        <p>Follow a leather shop’s campaign through the Studio.</p></header>
      <ol>{steps.map(([title, body, image, alt], i) => <li key={title}>
        <img src={"/home/bag/" + image + ".jpg"} alt={alt} width={220} height={240} />
        <div><span>0{i+1}</span><h2>{title}</h2><p>{body}</p></div>
      </li>)}</ol>
      <section className="business-guide" aria-labelledby="ad-sizes">
        <h2 id="ad-sizes">Choose the right placement</h2>
        <dl className="list">
          <div><dt>Story / Reels · 9:16</dt><dd>1080 × 1920 pixels for vertical video and stories.</dd></div>
          <div><dt>Feed · 4:5</dt><dd>1080 × 1350 pixels for portrait feed ads.</dd></div>
          <div><dt>Square · 1:1</dt><dd>1080 × 1080 pixels for square placements.</dd></div>
        </dl>
        <a className="more" href="/for">Explore advertising by industry</a>
      </section>
      <div className="walk-actions"><a className="btn main" href="/studio">Open Studio</a><a className="more" href="/guides">Explore creative guides</a></div>
    </main>
  </Page>;
}
