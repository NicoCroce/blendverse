import { useCallback } from 'react';
import type { UploadedImage } from '@blendverse/design';
import { ImageService } from '@app/Application/Services/ImageService';
import { useImageUpload } from './useImageUpload';

/**
 * Devuelve el `onUpload` del ImageUploader del Design System: sube el archivo
 * al servicio de imágenes en la carpeta indicada y devuelve id y miniatura.
 */
export const useImageUploadHandler = (folder: string) => {
  const { mutateAsync } = useImageUpload(folder);

  return useCallback(
    async (file: File): Promise<UploadedImage> => {
      const { data } = await mutateAsync(file);
      return {
        id: data.imageId,
        url: ImageService.getThumbnailUrl(folder, data.imageId),
      };
    },
    [folder, mutateAsync],
  );
};
