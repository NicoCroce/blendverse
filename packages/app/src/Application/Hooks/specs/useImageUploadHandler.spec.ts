import { renderHook } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useImageUploadHandler } from '../useImageUploadHandler';

const mutateAsync = vi.fn();

vi.mock('../useImageUpload', () => ({
  useImageUpload: () => ({ mutateAsync }),
}));

vi.mock('@app/Application/Services/ImageService', () => ({
  ImageService: {
    getThumbnailUrl: (folder: string, id: string) => `thumb/${folder}/${id}`,
  },
}));

const file = new File(['x'], 'a.png', { type: 'image/png' });

describe('useImageUploadHandler', () => {
  beforeEach(() => {
    mutateAsync.mockReset();
  });

  it('uploads the file and returns its id and thumbnail url', async () => {
    mutateAsync.mockResolvedValue({ data: { imageId: 'abc' } });
    const { result } = renderHook(() => useImageUploadHandler('articles'));

    await expect(result.current(file)).resolves.toEqual({
      id: 'abc',
      url: 'thumb/articles/abc',
    });
    expect(mutateAsync).toHaveBeenCalledWith(file);
  });

  it('propagates the upload error', async () => {
    mutateAsync.mockRejectedValue(new Error('falló'));
    const { result } = renderHook(() => useImageUploadHandler('articles'));

    await expect(result.current(file)).rejects.toThrow('falló');
  });
});
