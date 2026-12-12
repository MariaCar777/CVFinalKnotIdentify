curl -sI https://YOUR-SITE.netlify.app/vendor/opencv/4.12.0/opencv.js | grep -iE "cache-control|content-type"
curl -sI https://YOUR-SITE.netlify.app/ | grep -i content-security-policy
