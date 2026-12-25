// ERIS's model files are plain scripts that expect a global THREE. Listing only what they use keeps the build small.
import {
  AdditiveBlending, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DodecahedronGeometry, DoubleSide, Euler, ExtrudeGeometry, Float32BufferAttribute,
  FrontSide, Group, IcosahedronGeometry, Matrix4, Mesh, MeshLambertMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion, SRGBColorSpace, ShaderMaterial, Shape, SphereGeometry, Vector3, Vector4,
} from 'three';
globalThis.THREE = {
  AdditiveBlending, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DodecahedronGeometry, DoubleSide, Euler, ExtrudeGeometry, Float32BufferAttribute,
  FrontSide, Group, IcosahedronGeometry, Matrix4, Mesh, MeshLambertMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion, SRGBColorSpace, ShaderMaterial, Shape, SphereGeometry, Vector3, Vector4,
};
