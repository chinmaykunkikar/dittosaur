export function packThumbs(thumbs: { id: number; thumb: Buffer }[]): Buffer<ArrayBuffer> {
  return Buffer.concat(
    thumbs.flatMap(({ id, thumb }) => {
      const head = Buffer.alloc(8);
      head.writeUInt32LE(id, 0);
      head.writeUInt32LE(thumb.length, 4);
      return [head, thumb];
    }),
  );
}
