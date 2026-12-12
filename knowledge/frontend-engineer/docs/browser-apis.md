# Browser Apis
Sources: https://developer.mozilla.org/en-US/docs/Web/API/createImageBitmap · https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia · https://developer.mozilla.org/en-US/docs/Web/API/URL/createObjectURL_static

- `createImageBitmap(blob, {imageOrientation: "from-image"})` decodes and respects EXIF rotation; transferable to a worker.
- `getUserMedia` needs HTTPS or localhost; stop all tracks when done.
- Revoke object URLs after the image loads to free memory.
