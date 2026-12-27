import { describe, expect, it } from 'vitest';
import { LibraryFolderItemsPipe, LibraryFolderQueryPipe } from './book-query.pipe';

describe('library folders', () => {
  const folders = new LibraryFolderQueryPipe();
  const items = new LibraryFolderItemsPipe();
  const root = { rootId: 1, segments: [] };
  it('keeps literal folder names and defaults to a bounded page', () => {
    const segments = ['100%_real', 'Café 📚', ' #2 '];
    expect(folders.transform({ ...root, segments })).toEqual({ ...root, segments, pagination: { page: 0, size: 50 } });
    expect(items.transform(root).sort).toEqual([{ field: 'title', dir: 'asc' }]);
  });
  it.each(['', '.', '..', '/', 'a/b', '\\', '\0', 'a\n', 'é'.repeat(128)])('rejects invalid components %j', (name) => {
    expect(() => folders.transform({ ...root, segments: [name] })).toThrow();
  });
  it.each([
    { rootId: 0 },
    { filter: {} },
    { pagination: { size: 201 } },
    { pagination: { page: 1000000, size: 50 } },
    { segments: Array(24).fill('a'.repeat(220)) },
  ])('rejects invalid scope or page', (change) => {
    expect(() => items.transform({ ...root, ...change })).toThrow();
  });
});
