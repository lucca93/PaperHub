// Calm: takes the force out of the two blotch tiles from stift.mjs without changing stift.mjs.
// Full strength lays large grey clouds over sky and walls. On e-ink they look like ghost images, and every grain costs file size.
//   svg = ruhig(blatt(…))            for large images with a lot of sky or wall
// The opacity is set on the individual tile image, not on the group: on the group the browser creates an
// intermediate layer over the whole grid for each shape and, with many shapes (map, base), simply leaves out areas.
export const ruhig = (svg, { wash = 0.5, schmutz = 0.42 } = {}) => svg.replace('<image id="wash0"', `<image id="wash0" opacity="${wash}"`).replace('<image id="schmutz0"', `<image id="schmutz0" opacity="${schmutz}"`)
