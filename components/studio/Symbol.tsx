const paths = {
  coins:"M9 10C5 10 2 8.5 2 7s3-3 7-3 7 1.5 7 3-3 3-7 3ZM2 7v8c0 2 3 3 6 3m-6-7c0 2 3 3 6 3m8-7v3m0 6c-3.3 0-6-1.3-6-3s2.7-3 6-3 6 1.3 6 3-2.7 3-6 3Zm-6-3v5c0 4 12 4 12 0v-5",
  image:"M4 3h16q2 0 2 2v14q0 2-2 2H4q-2 0-2-2V5q0-2 2-2Zm-2 14 6-6 4 4 5-6 5 6M8 7h.1",
  add:"M13 4H4q-2 0-2 2v13q0 2 2 2h16q2 0 2-2v-8M2 17l6-6 4 4 5-5 5 6M8 7h.1M19 1v6m-3-3h6",
  link:"M10 13a5 5 0 0 0 7 0l4-4a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-4 4a5 5 0 0 0 7 7l2-2",
  down:"m5 9 7 7 7-7", arrow:"M5 19 19 5M6 5h13v13",
  bulb:"M9 18c0-4-5-4-5-10a8 8 0 1 1 16 0c0 6-5 6-5 10zm0 3h6m-5 2h4",
  video:"M2 5h14v14H2zM16 10l6-4v12l-6-4",
  person:"M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm-9 9c0-5 4-7 9-7s9 2 9 7",
  cut:"M6 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm0 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM8.5 8 21 19M8.5 16 21 5"
};
export function SymbolIcon({name}:{name:keyof typeof paths}) {
  return <svg className="csSymbol" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]}/></svg>;
}
