import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ImageUploader, type UploadedImage } from '../ImageUploader';

const mutateAsync = vi.fn();

vi.mock('@app/Application/Hooks/useImageUpload', () => ({
  useImageUpload: () => ({ mutateAsync }),
}));

const images: UploadedImage[] = [
  { id: 1, url: 'http://x/1.webp', isMain: true },
  { id: 2, url: 'http://x/2.webp' },
];

const makeFile = (name: string, type: string, sizeBytes = 10) =>
  new File([new Uint8Array(sizeBytes)], name, { type });

const selectFiles = (files: File[]) =>
  fireEvent.change(screen.getByTestId('image-uploader-input'), {
    target: { files },
  });

describe('ImageUploader', () => {
  beforeEach(() => {
    mutateAsync.mockReset();
  });

  it('renders the given images and marks the main one', () => {
    render(<ImageUploader folder="f" value={images} onChange={vi.fn()} />);
    expect(screen.getAllByTestId('image-uploader-item')).toHaveLength(2);
    expect(screen.getByText('Principal')).toBeInTheDocument();
  });

  it('shows an error for an invalid type and does not upload', () => {
    render(<ImageUploader folder="f" value={[]} onChange={vi.fn()} />);
    selectFiles([makeFile('doc.pdf', 'application/pdf')]);
    expect(screen.getByRole('alert')).toHaveTextContent('tipo de archivo');
    expect(mutateAsync).not.toHaveBeenCalled();
  });

  it('shows an error when the file exceeds maxSizeMb', () => {
    render(
      <ImageUploader folder="f" value={[]} onChange={vi.fn()} maxSizeMb={1} />,
    );
    selectFiles([makeFile('big.png', 'image/png', 2 * 1024 * 1024)]);
    expect(screen.getByRole('alert')).toHaveTextContent('1MB');
    expect(mutateAsync).not.toHaveBeenCalled();
  });

  it('uploads a valid file and calls onChange with the new image', async () => {
    mutateAsync.mockResolvedValue({ data: { imageId: 'abc' } });
    const onChange = vi.fn();
    render(<ImageUploader folder="f" value={[]} onChange={onChange} />);
    selectFiles([makeFile('a.png', 'image/png')]);
    await waitFor(() => expect(onChange).toHaveBeenCalledTimes(1));
    const [updated] = onChange.mock.calls[0];
    expect(updated).toHaveLength(1);
    expect(updated[0]).toMatchObject({ id: 'abc', isMain: true });
  });

  it('respects maxFiles', () => {
    render(
      <ImageUploader
        folder="f"
        value={images}
        onChange={vi.fn()}
        maxFiles={2}
      />,
    );
    selectFiles([makeFile('a.png', 'image/png')]);
    expect(screen.getByRole('alert')).toHaveTextContent('máximo 2');
    expect(mutateAsync).not.toHaveBeenCalled();
  });

  it('calls onRemove and onChange when removing', () => {
    const onRemove = vi.fn();
    const onChange = vi.fn();
    render(
      <ImageUploader
        folder="f"
        value={images}
        onChange={onChange}
        onRemove={onRemove}
      />,
    );
    fireEvent.click(screen.getAllByLabelText('Eliminar imagen')[0]);
    expect(onRemove).toHaveBeenCalledWith(images[0]);
    // la principal se removió: la restante pasa a ser principal
    expect(onChange).toHaveBeenCalledWith([
      { id: 2, url: 'http://x/2.webp', isMain: true },
    ]);
  });

  it('calls onSetMain and onChange when setting main', () => {
    const onSetMain = vi.fn();
    const onChange = vi.fn();
    render(
      <ImageUploader
        folder="f"
        value={images}
        onChange={onChange}
        onSetMain={onSetMain}
      />,
    );
    fireEvent.click(
      screen.getAllByLabelText('Establecer como imagen principal')[1],
    );
    expect(onSetMain).toHaveBeenCalledWith({ ...images[1], isMain: true });
    expect(onChange).toHaveBeenCalledWith([
      { ...images[0], isMain: false },
      { ...images[1], isMain: true },
    ]);
  });

  it('blocks interaction when disabled', () => {
    const onRemove = vi.fn();
    const onSetMain = vi.fn();
    render(
      <ImageUploader
        folder="f"
        value={images}
        onChange={vi.fn()}
        onRemove={onRemove}
        onSetMain={onSetMain}
        disabled
      />,
    );
    expect(screen.getByTestId('image-uploader-input')).toBeDisabled();
    fireEvent.click(screen.getAllByLabelText('Eliminar imagen')[0]);
    fireEvent.click(
      screen.getAllByLabelText('Establecer como imagen principal')[0],
    );
    expect(onRemove).not.toHaveBeenCalled();
    expect(onSetMain).not.toHaveBeenCalled();
  });
});
