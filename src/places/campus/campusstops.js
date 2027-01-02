// Where drivers stop at a sign, from the paint in the 2024 lidar and pictures of the places: the line across the lane, which way one drives there, and where the sign stands.
// `all`: a stop for everybody, with the "All way" plate. The one at John Wright Drive and Charger Way has four of them.
export const SIGNS = [
  { a: [179.9, 362.3], b: [178.1, 367.9], h: [.94, .34], sign: [181.4, 371.8] },
  { a: [584.6, 26.9], b: [591.6, 26.9], h: [0, -1], sign: [593.4, 27.8], all: true }, { a: [580.2, -4.4], b: [588.25, -4.4], h: [0, 1], sign: [578.6, -5.4], all: true },
  { a: [573.4, 9.6], b: [573.4, 15.2], h: [1, 0], sign: [572.6, 17.4], all: true }, { a: [598.3, 8.2], b: [598.3, 12], h: [-1, 0], sign: [599.4, 6.4], all: true },
  // the two at the triangle by the Duck Pond: on the way to Sparkman Drive, and coming up along the water
  { a: [121.2, 343], b: [121, 347.9], h: [-1, 0], sign: [122.6, 341.8] }, { a: [143, 301.4], b: [146.9, 303.7], h: [.51, -.86], sign: [148.3, 305.4] }];
