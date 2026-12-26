import test from "node:test";
import assert from "node:assert/strict";
import {metadata} from "../lib/studio/website";

function listing(nodes: object[]) {
  return metadata('<script type="application/ld+json">'+JSON.stringify({"@graph": nodes})+'</script>', true);
}

test("use main entity and its referenced photo over a suggested product", () => {
  assert.deepEqual(listing([
    {"@type":"WebPage",mainEntity:{"@id":"#cream"}},
    {"@type":"Product",name:"Other"},
    {"@type":["Thing","https://schema.org/Product"],"@id":"#cream",name:"Pear &amp; Amber",image:[null,{"@id":"#front"}],description:"<p>Body cream</p>"},
    {"@type":"ImageObject","@id":"#front",contentUrl:"/front.jpg"}
  ]), {name:"Pear & Amber",image:"/front.jpg",description:"Body cream"});
});

test("do not pick a variant arbitrarily", () => {
  assert.equal(listing(["Red","Blue"].map(name => ({"@type":"Product",name}))).name,"");
});

test("social metadata can supply a missing image", () => {
  assert.equal(metadata('<meta property="twitter:image:src" content="/item.jpg">',true).image,"/item.jpg");
});

import {fillLine} from "../lib/studio/doc";
test("headlines preserve brand case and literal product text", () => {
  assert.equal(fillLine("Meet {x}", "Liora body lotion", "en"), "Meet Liora body lotion");
  assert.equal(fillLine("{x}", "Pack $&", "en"), "Pack $&");
});
