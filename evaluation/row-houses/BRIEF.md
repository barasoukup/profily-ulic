# Counting floors on photos
Each image <id>.jpg is a street photo; the house in question is the one in the MIDDLE of the picture, nearest to the camera
(panoramas are cropped to it). You do not see any drawing or guess of ours. For each photo, read the image yourself and give:
- "floors": the number of full storeys below the eaves or the flat roof edge, ground floor included (an integer; null if the
  house is not visible).
- "attic": true if the roof holds an inhabited floor (dormers, roof windows, a high mansard), else false.
- "kind": "tenement" (urban building of several flats, usually 3+ floors, often shop at the ground), "row" (a house joined to
  its neighbours in a street row, one or a few flats), "detached" (stands free), "block" (modern or post-war block of flats,
  flat roof), or "other" (shop, hall, school, garage, farm…).
- "roof": "pitched", "flat" or "other".
- "sure": "yes" or "no" (the house is clearly the one in the middle and the storeys can be counted).
Write JSON to the file named in your task: {"DE01": {"floors": 2, "attic": true, "kind": "row", "roof": "pitched", "sure": "yes"}, …}
and reply with one line only. Judge honestly: there is no expected answer.
