import { useEffect, useRef, useState } from 'react';
import { Loader, Star, Upload, X } from 'lucide-react';
import { useImageUpload } from '@app/Application/Hooks/useImageUpload';
import { ImageService } from '@app/Application/Services/ImageService';
import { getImageFileError } from '@app/Application/Helpers/imageFiles';

export interface UploadedImage {
  id?: number | string;
  url: string;
  isMain?: boolean;
}

export interface ImageUploaderProps {
  /** Carpeta S3 que recibe useImageUpload. */
  folder: string;
  /** Imágenes actuales (controlado). */
  value: UploadedImage[];
  onChange: (images: UploadedImage[]) => void;
  onSetMain?: (image: UploadedImage) => void;
  onRemove?: (image: UploadedImage) => void;
  maxFiles?: number;
  maxSizeMb?: number;
  accept?: string;
  disabled?: boolean;
}

export const ImageUploader = ({
  folder,
  value,
  onChange,
  onSetMain,
  onRemove,
  maxFiles = 10,
  maxSizeMb = 5,
  accept = 'image/*',
  disabled = false,
}: ImageUploaderProps) => {
  const [dragActive, setDragActive] = useState(false);
  const [pending, setPending] = useState(0);
  const [errors, setErrors] = useState<string[]>([]);
  const { mutateAsync: uploadImage } = useImageUpload(folder);

  // Último valor conocido: las subidas async no deben ver un closure viejo.
  const valueRef = useRef(value);
  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  const isBlocked = disabled;

  const processFiles = async (fileList: FileList | File[]) => {
    if (isBlocked) return;
    const files = Array.from(fileList);
    const newErrors: string[] = [];
    const valid: File[] = [];
    let slots = maxFiles - valueRef.current.length - pending;

    for (const file of files) {
      const error = getImageFileError(file, { accept, maxSizeMb });
      if (error) {
        newErrors.push(error);
      } else if (slots <= 0) {
        newErrors.push(`"${file.name}": máximo ${maxFiles} imágenes`);
      } else {
        valid.push(file);
        slots -= 1;
      }
    }
    setErrors(newErrors);
    if (valid.length === 0) return;

    setPending((p) => p + valid.length);
    await Promise.all(
      valid.map(async (file) => {
        try {
          const response = await uploadImage(file);
          const imageId = response.data.imageId;
          const current = valueRef.current;
          const image: UploadedImage = {
            id: imageId,
            url: ImageService.getThumbnailUrl(folder, imageId),
            isMain: !current.some((img) => img.isMain),
          };
          const updated = [...current, image];
          valueRef.current = updated;
          onChange(updated);
        } catch (err) {
          setErrors((prev) => [
            ...prev,
            `"${file.name}": ${err instanceof Error ? err.message : 'Error al subir la imagen'}`,
          ]);
        } finally {
          setPending((p) => p - 1);
        }
      }),
    );
  };

  const handleDrag = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (isBlocked) return;
    if (e.type === 'dragenter' || e.type === 'dragover') setDragActive(true);
    else if (e.type === 'dragleave') setDragActive(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    void processFiles(e.dataTransfer.files);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    if (input.files) void processFiles(input.files);
    input.value = '';
  };

  const setMain = (image: UploadedImage) => {
    if (isBlocked) return;
    onChange(
      valueRef.current.map((img) => ({ ...img, isMain: img === image })),
    );
    onSetMain?.({ ...image, isMain: true });
  };

  const remove = (image: UploadedImage) => {
    if (isBlocked) return;
    let updated = valueRef.current.filter((img) => img !== image);
    if (image.isMain && updated.length > 0) {
      updated = updated.map((img, i) => ({ ...img, isMain: i === 0 }));
    }
    onChange(updated);
    onRemove?.(image);
  };

  return (
    <div>
      <div
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        className={`relative rounded-lg border-2 border-dashed p-8 text-center transition-colors ${
          dragActive
            ? 'border-blue-500 bg-blue-50'
            : 'border-gray-300 bg-gray-50 hover:border-gray-400'
        } ${isBlocked ? 'cursor-not-allowed opacity-60' : ''}`}
      >
        <input
          type="file"
          multiple
          accept={accept}
          onChange={handleFileSelect}
          disabled={isBlocked}
          aria-label="Seleccionar imágenes"
          data-testid="image-uploader-input"
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
        />
        <div className="pointer-events-none">
          {pending > 0 ? (
            <Loader className="mx-auto mb-2 h-12 w-12 animate-spin text-gray-400" />
          ) : (
            <Upload className="mx-auto mb-2 h-12 w-12 text-gray-400" />
          )}
          <p className="font-medium text-gray-600">
            Arrastrá imágenes aquí o hacé clic para seleccionar
          </p>
          <p className="text-sm text-gray-400">
            Hasta {maxFiles} imágenes de {maxSizeMb}MB
          </p>
        </div>
      </div>

      {errors.length > 0 && (
        <ul role="alert" className="mt-2 space-y-1 text-sm text-red-600">
          {errors.map((error, i) => (
            <li key={`${error}-${i}`}>{error}</li>
          ))}
        </ul>
      )}

      {value.length > 0 && (
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {value.map((image, index) => (
            <div
              key={image.id ?? image.url}
              data-testid="image-uploader-item"
              className={`group relative overflow-hidden rounded-lg border-2 transition-all ${
                image.isMain
                  ? 'border-blue-500 ring-2 ring-blue-300'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <img
                src={image.url}
                alt={`Imagen ${index + 1}`}
                className="h-32 w-full object-cover"
              />
              <div className="absolute inset-0 flex items-center justify-center gap-2 bg-black/0 transition-all group-hover:bg-black/40">
                <button
                  type="button"
                  onClick={() => setMain(image)}
                  disabled={isBlocked}
                  title="Establecer como imagen principal"
                  aria-label="Establecer como imagen principal"
                  className={`rounded-full p-2 transition-all disabled:cursor-not-allowed ${
                    image.isMain
                      ? 'bg-blue-500 text-white'
                      : 'bg-white text-gray-600 opacity-0 group-hover:opacity-100'
                  }`}
                >
                  <Star
                    size={16}
                    fill={image.isMain ? 'currentColor' : 'none'}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => remove(image)}
                  disabled={isBlocked}
                  title="Eliminar imagen"
                  aria-label="Eliminar imagen"
                  className="rounded-full bg-red-500 p-2 text-white opacity-0 transition-opacity hover:bg-red-600 group-hover:opacity-100 disabled:cursor-not-allowed"
                >
                  <X size={16} />
                </button>
              </div>
              {image.isMain && (
                <div className="absolute top-2 left-2 rounded bg-blue-500 px-2 py-1 text-xs text-white">
                  Principal
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
