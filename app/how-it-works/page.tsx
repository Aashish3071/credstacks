import { Page } from "@/components/Chrome";

export const metadata = {
  title: "How to create an image or video ad | Credstacks",
  description: "Follow a product photo from upload to export. Choose an ad goal, adjust the headline and preview three social formats in Credstacks Studio.",
  alternates: { canonical: "/how-it-works" },
};

const steps = [
  ["Choose your photo", "Open Create in the Studio. Drop in a product photo and type a short description, such as “Tan leather handbag”. Leave space around the handles and base so the bag fits a square crop.", "photo", "Original handbag photo"],
  ["Give the ad a purpose", "For a gifting campaign, select the gift idea. Add a confirmed detail such as gift wrapping or the price. Choose the language your customers use and open More to change the suggested headline.", "feed", "Gift campaign for the bag in a portrait feed layout"],
  ["Choose image or video", "Use Image to keep the photo still. For a short video, choose Video and Gentle movement to add a slow zoom. If you choose AI footage, check the allowance shown before you start.", "story", "Vertical Story layout featuring the handbag"],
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
      <div className="walk-actions"><a className="btn main" href="/studio">Open Studio</a><a className="more" href="/guides">Explore creative guides</a></div>
    </main>
  </Page>;
}
