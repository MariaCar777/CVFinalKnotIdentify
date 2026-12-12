const c = document.createElement("canvas"); c.width = video.videoWidth; c.height = video.videoHeight;
c.getContext("2d").drawImage(video, 0, 0); c.toBlob((b) => identify(b), "image/jpeg", 0.92);
