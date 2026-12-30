// Transfer decoded surfaces directly to the renderer.
self.onmessage = async ({ data: { index, file } }) => {
  try {
    const bitmap = await createImageBitmap(file);
    self.postMessage({ index, bitmap }, [bitmap]);
  } catch {
    self.postMessage({ index, bitmap: null });
  }
};
