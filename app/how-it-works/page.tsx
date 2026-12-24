import { Page } from "@/components/Chrome";

export const metadata = {
  title: "How to create an image or video ad | Credstacks",
  description: "Follow a product photo from upload to export. Choose an ad goal, adjust the headline and preview three social formats in Credstacks Studio.",
  alternates: { canonical: "/how-it-works" },
};

const steps = [
  ["Choose your photo", "Open the Studio and choose the image or video ad editor. Drop in a product photo and type a short description, such as “Tan leather handbag”. Leave space around the handles and base so the bag fits a square crop.", "photo", "Original handbag photo"],
  ["Give the ad a purpose", "For a gifting campaign, select the gift idea. Add a confirmed detail such as gift wrapping or the price. Choose the language your customers use and open More to change the suggested headline.", "feed", "Gift campaign for the bag in a portrait feed layout"],
  ["Choose image or video", "Use Image to keep the photo still. For a short video, choose Video and add gentle movement. For a creator-led UGC or product video, plan a storyboard in Studio. Review the clip-credit estimate before starting paid AI generation.", "story", "Vertical Story layout featuring the handbag"],
  ["Review and download", "Open your design in My ads. Check the text, crop and call to action in each size. Download a PNG for a still image or an MP4 for video, then upload the file to your chosen platform. Free-testing drafts and exports remain in your browser.", "square", "Square ad for the same bag with a different offer"],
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
        <h2>Test an ad before spending credits</h2>
        <p>Free testing assembles your own clips and original product picture on this browser. Choose Static, Video or UGC, review the shot directions, upload footage if needed, and export. It never submits a paid provider generation request. If you generate clips elsewhere, verify that provider’s allowance separately.</p>
        <p><a className="more" href="/studio/free-test">Open Free testing</a> · <a className="more" href="/for">Explore advertising by industry</a></p>
      </section>
      <div className="walk-actions"><a className="btn main" href="/studio">Open Studio</a><a className="more" href="/guides">Explore creative guides</a></div>
    </main>
  </Page>;
}
