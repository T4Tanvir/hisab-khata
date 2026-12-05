import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  DEFAULT_CATEGORY_TREE,
  LEGACY_DEFAULT_RENAMES,
  TRANSFER_FEE_CATEGORY,
  createCategorySchema,
} from '../index';

describe('Default category tree (@hisab/shared)', () => {
  it('every default passes the category schema (name and short label limits)', () => {
    for (const parent of DEFAULT_CATEGORY_TREE) {
      const res = createCategorySchema.safeParse(parent);
      assert.ok(res.success, `parent ${parent.name}`);
      for (const child of parent.children) {
        const childRes = createCategorySchema.safeParse({ ...child, type: parent.type, color: parent.color, parentId: 'p' });
        assert.ok(childRes.success, `child ${child.name}`);
      }
    }
  });

  it('main category names are unique per type, and sub-category names unique under their parent', () => {
    const seen = new Set<string>();
    for (const parent of DEFAULT_CATEGORY_TREE) {
      const key = `${parent.type}:${parent.name.normalize('NFC')}`;
      assert.ok(!seen.has(key), `duplicate main ${key}`);
      seen.add(key);
      const kids = new Set(parent.children.map((c) => c.name.normalize('NFC')));
      assert.strictEqual(kids.size, parent.children.length, `duplicate child under ${parent.name}`);
    }
  });

  it('legacy renames point at existing main categories', () => {
    const names = new Set(DEFAULT_CATEGORY_TREE.map((p) => p.name));
    for (const target of Object.values(LEGACY_DEFAULT_RENAMES)) assert.ok(names.has(target), target);
  });

  it('the transfer fee category exists in the tree as an expense', () => {
    const parent = DEFAULT_CATEGORY_TREE.find((p) => p.name === TRANSFER_FEE_CATEGORY.parent);
    assert.ok(parent);
    assert.strictEqual(parent.type, 'expense');
    assert.ok(parent.children.some((c) => c.name === TRANSFER_FEE_CATEGORY.child));
  });
});
