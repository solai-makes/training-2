# Interactive room

Shop the room now has an optional 3D room view, loaded on demand using Three.js and OrbitControls. Drag or use left/right arrow keys to rotate, scroll/pinch to zoom, Home or Reset view to restore the camera. Auto-rotate starts only with the explicit button. Click a 3D product or the eight accessible product buttons to use the existing catalog detail/cart panel. Illustration remains available, including as the fallback if WebGL is unavailable.

The model uses local geometric objects and no external 3D services or textures. The render loop pauses for hidden tabs, inactive mode and offscreen canvases; observers, events, controls, geometry, materials and renderer are disposed on unmount.

Geometry/selection tests and production builds verify integration. Browser automation was unavailable in this session, so live GPU interaction has not been visually verified.

The 2D illustration now uses a single responsive SVG drawing with a 1024×720 coordinate system. An aspect-ratio stage keeps the artwork and eight HTML product markers aligned in standard and fullscreen layouts. The chair is drawn as a connected unit with back, cushion, support, base and wheels. The separate original preview artifact was updated to the same illustration and now includes all eight sample pieces. Staff delivery actions and metadata are separately spaced blocks.
