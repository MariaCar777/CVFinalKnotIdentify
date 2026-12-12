---
name: worker-messaging
description: Talk to the OpenCV worker safely.
---

# Talk to the OpenCV worker safely

Messages are {id, type, payload}. Transfer ImageBitmaps (postMessage(msg, [bitmap])). The worker always replies {id, ok, result|error}. The client rejects after 30 s and restarts the worker. The main thread never calls cv.*.
