# ADR 0026: DOM camera and projected corners

Status: accepted for the Reference editor, Try and standalone Vanilla CSS WAAPI JS.

## Coordinates

All distances use CSS pixels and angles use degrees. Positive X points right, Y down and Z toward the viewer. Matrices are stored row-major and multiply homogeneous column vectors on the left. The rightmost factor acts first. A layer with frame origin F, center C, load offsets X and Y, scale S and static plus animated rotation R has the following local matrix.

```text
L = T(F + C + [X,Y]) Rz(R) Scale(S,S,1) Tz(Z) Rx(tiltX) Ry(tiltY) T(-C)
W = Wparent L
View = T(O) Perspective(p) Scale(zoom,zoom,1) T(-O.x-panX,-O.y-panY,dolly)
clip = View W [x,y,0,1]
screen = [clip.x/clip.w,clip.y/clip.w]
```

O is the normalized camera origin multiplied by the artboard dimensions. Each CSS box pivots about its center. Positive pan moves the camera toward increasing coordinates, shifting content oppositely. Dolly changes relative magnification by depth. Zoom scales X and Y uniformly. The perspective matrix has −1/p in row four, column three, so a plane at constant Z is magnified by p/(p−Z). At p=800 and Z=200, a centered 200 × 100 card becomes 266.6667 × 133.3333. A 100 px dolly toward that card changes its scale to 1.6. A zoom of 1.6 at dolly zero would instead give 2.1333.

## Ownership and safety

- The outer artboard handles viewport fit and clipping. An inner world owns projection and camera origin. It and intermediate groups use preserve-3d. Native depth sorting applies, with document order for coplanar siblings.
- The layer's absolute frame owns layout. Web Animations uses CSS individual translate, rotate and scale, followed by the transform list for depth. Reference combines these factors in the same sequence. This shared pivot avoids creating a flattening wrapper. Ordinary projects omit the world and keep their existing output.
- Native buttons keep the hit box. Optional fine-pointer tilt uses the magnetic controller's bounded sample and rotates only its visual child. Escape, cancellation, blur and reduced motion clear travel. Y flips use discrete visibility and hidden backfaces so an inactive face cannot be tabbed into. An edge-on plane has no target area.
- Depth and camera endpoints interpolate linearly for at most 5000 ms. Missing endpoint properties hold their base value. The reader checks a conservative sphere around each tilted layer and accumulates ancestor offsets, local travel, scale and Z bounds. This can reject a safe but tightly framed composition. Keep at least 5% of perspective in front of the camera. Each probe rechecks w and returns the minimum actual plane distance. Invalid perspective, zero scale and non-finite coordinates fail. The planar inverse solves the two equations for local x and y at z=0. A nearly zero determinant raises a singular projection error.
- Only direct single-pass load tracks are allowed. Unsupported combinations fail validation, including grouping opacity, masks, filters and blending that would flatten a subtree. Keep paint on leaves. Do not add overflow, clip-path or masks inside the preserved world. The artboard can clip the completed projection.
- The reduced pose is the final load frame. The user can still scrub manually. Use a readable final face. No continuous camera tracking, mesh import, lighting or shader runtime is implied.

## Delivery and rollback

Use `projectDepth(project, timeMs)` for renderer-independent corners, world-to-clip matrices and plane distance. `localPoint(matrix, x, y)` maps a projected artboard point into the layer. `depthAnimations` supplies the DOM frame lists. Other exports and bindings reject depth, including script-free output. Rendering parity is tested in `tests/e2e/specs/depth-camera.spec.ts`. To roll back creation, hide Depth & camera and disable setDepth creation while keeping the v11 reader and export gate. Explicitly remove depth to return to a flat project.
