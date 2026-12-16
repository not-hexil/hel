// Packs the chosen Kenney models (CC0) into one file, assets/models/props.glb
import { readdirSync } from "node:fs";
import path from "node:path";
import { NodeIO, PropertyType } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, mergeDocuments, prune, quantize, textureCompress, unpartition, weld } from "@gltf-transform/functions";
import obj2gltf from "obj2gltf";
import sharp from "sharp";

const wanted = {
  "furniture-kit": "desk computerScreen chairDesk bookcaseOpen bookcaseClosedDoors books lampRoundTable lampSquareTable lampRoundFloor pottedPlant sideTable sideTableDrawers table televisionVintage rugRound rugRectangle cardboardBoxClosed",
  "nature-kit": "tree_pineRoundC tree_pineTallA_detailed tree_oak_dark tree_default tree_fat campfire_stones campfire_logs log_large log_stack stump_round rock_tallA mushroom_redGroup flower_yellowC flower_redA plant_flatTall grass_large grass fence_planksDouble tent_smallOpen",
  "food-kit": "banana fish pizza mug cup-tea cup-saucer steamer dim-sum pie utensil-spoon cookie-chocolate",
  "castle-kit": "flag-pennant",
  "graveyard-kit": "candle candle-multiple detail-chalice bench pumpkin-carved",
  "mini-dungeon": "banner character-human barrel",
  "mini-arena": "weapon-sword character-soldier",
  "survival-kit": "box-large tree-log-small",
  "holiday-kit": "sock-red lights-colored lantern",
};

const colours = {
  wood: "a8744a", woodDark: "7c5236", woodBark: "80573e", woodBarkDark: "62412f", woodInner: "d3a878",
  metal: "aebcba", metalMedium: "8b9896", metalDark: "39444a", carpet: "b5573d", carpetDarker: "8e3f2c", carpetWhite: "efe6d4", lamp: "f3dfa0",
  plant: "5f9a6c", leafsDark: "2f6152", leafsGreen: "4f8f66", grass: "5d9c63", stone: "8b959a", fur: "a3764c", _defaultMat: "e9e2d0",
  colorRed: "c8533b", colorRedDark: "9a3b2c", colorYellow: "e9b23f", colorPurple: "9a84b4",
};

const linear = (hex) => hex.match(/../g).map((c) => parseInt(c, 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));

const [kits, target] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const out = await io.readJSON({ json: { asset: { version: "2.0" } }, resources: {} });
const stage = out.createScene("props");
out.getRoot().setDefaultScene(stage);
const seen = new Set();
for (const [kit, names] of Object.entries(wanted)) {
  const files = readdirSync(path.join(kits, kit), { recursive: true }).map(String);
  for (const name of names.split(" ")) {
    const file = files.find((f) => path.basename(f) === `${name}.glb`) ?? files.find((f) => path.basename(f) === `${name}.gltf`) ?? files.find((f) => path.basename(f) === `${name}.obj`);
    if (!file) throw new Error(`${kit}: no ${name}`);
    const full = path.join(kits, kit, file);
    const one = full.endsWith(".obj") ? await io.readBinary(await obj2gltf(full, { binary: true })) : await io.read(full);
    for (const a of one.getRoot().listAnimations()) a.dispose();
    for (const n of one.getRoot().listNodes()) n.setSkin(null);
    for (const m of one.getRoot().listMeshes()) for (const part of m.listPrimitives()) for (const a of part.listSemantics()) if (/^(JOINTS|WEIGHTS)/.test(a)) part.setAttribute(a, null);
    const id = seen.has(name) ? `${kit}/${name}` : name;
    seen.add(name);
    const map = mergeDocuments(out, one);
    const holder = out.createNode(id);
    for (const scene of one.getRoot().listScenes()) {
      const copy = map.get(scene);
      for (const child of copy.listChildren()) holder.addChild(child);
      copy.dispose();
    }
    stage.addChild(holder);
  }
}
for (const m of out.getRoot().listMaterials()) {
  if (colours[m.getName()]) m.setBaseColorFactor([...linear(colours[m.getName()]), 1]);
  m.setMetallicFactor(0).setRoughnessFactor(1);
}
await out.transform(dedup(), prune(), weld(), textureCompress({ encoder: sharp, targetFormat: "webp", resize: [512, 512], quality: 90 }), quantize(), dedup({ propertyTypes: [PropertyType.TEXTURE, PropertyType.MATERIAL] }), prune(), unpartition());
await io.write(target, out);
console.log(`${seen.size} models, ${out.getRoot().listMaterials().length} materials, ${out.getRoot().listTextures().length} textures`);
