import config from "../../card-config.json" with { type: "json" };

/**
 * 絞り込みの試験で選ぶ道筋。階層の先頭を設定ファイルから読むので、
 * card-config.json の分類を入れ替えても試験を書き直さなくてよい。
 */
const category = config.hierarchy[0];
const subcategory = category.children[0];
const leaf = subcategory.leaves[0];

export const first = {
  category: category.id,
  subcategory: subcategory.id,
  leaf: leaf.id,
};
