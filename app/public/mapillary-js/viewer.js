// Mapillary's viewer in its frame (viewer.html): #token=…&id=…&at=… (at: the share of a panorama's width that looks along
// the profile). Each image shown, the first and each one walked to, is told to the page (app/mapillary.js) for its date,
// author and link.
(function () {
  var p = new URLSearchParams(location.hash.slice(1)), at = p.get("at"), first = true;
  var viewer = new mapillary.Viewer({ accessToken: p.get("token"), container: "viewer", imageId: p.get("id"), component: { cover: false } });
  viewer.on("image", function (e) {
    var image = e.image;
    if (first && at !== null) viewer.setCenter([+at, 0.5]);
    first = false;
    parent.postMessage({ mapillary: { id: image.id, capturedAt: image.capturedAt, author: image.creatorUsername || "", pano: image.cameraType === "spherical" } }, location.origin);
  });
})();
