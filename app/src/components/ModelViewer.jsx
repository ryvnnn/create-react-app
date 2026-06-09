import { useEffect, useRef, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const HIGHLIGHT_EMISSIVE = 0x334455;

export default function ModelViewer({
  flatVerts,
  regionIds,
  regionCount,
  colors,
  selectedRegion,
  onRegionClick,
}) {
  const mountRef = useRef(null);
  const stateRef = useRef({});

  // Build per-face color attribute from region→color mapping
  const buildColorBuffer = useCallback((geometry, regionIds, colors, selectedRegion) => {
    const triCount = regionIds.length;
    const colorAttr = new Float32Array(triCount * 9); // 3 verts × 3 channels

    for (let fi = 0; fi < triCount; fi++) {
      const rid = regionIds[fi];
      const hex = colors[rid] || '#808080';
      const r = parseInt(hex.slice(1, 3), 16) / 255;
      const g = parseInt(hex.slice(3, 5), 16) / 255;
      const b = parseInt(hex.slice(5, 7), 16) / 255;

      const bright = rid === selectedRegion ? 1.4 : 1.0;

      for (let v = 0; v < 3; v++) {
        colorAttr[fi * 9 + v * 3] = Math.min(r * bright, 1);
        colorAttr[fi * 9 + v * 3 + 1] = Math.min(g * bright, 1);
        colorAttr[fi * 9 + v * 3 + 2] = Math.min(b * bright, 1);
      }
    }

    geometry.setAttribute('color', new THREE.BufferAttribute(colorAttr, 3));
  }, []);

  // Initial scene setup
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount || !flatVerts) return;

    const w = mount.clientWidth;
    const h = mount.clientHeight;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(w, h);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    mount.appendChild(renderer.domElement);

    // Scene & camera
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1e293b);

    const camera = new THREE.PerspectiveCamera(45, w / h, 0.01, 10000);

    // Lighting
    scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    const dir = new THREE.DirectionalLight(0xffffff, 0.8);
    dir.position.set(1, 2, 3);
    scene.add(dir);
    const dir2 = new THREE.DirectionalLight(0x8090ff, 0.3);
    dir2.position.set(-2, -1, -1);
    scene.add(dir2);

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.1;

    // Build geometry
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(flatVerts.slice(), 3));
    geometry.computeVertexNormals();
    buildColorBuffer(geometry, regionIds, colors, selectedRegion);

    const material = new THREE.MeshLambertMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
    });

    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    // Fit camera to model
    geometry.computeBoundingBox();
    const box = geometry.boundingBox;
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    box.getCenter(center);
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z);

    mesh.position.sub(center);
    camera.position.set(0, 0, maxDim * 2);
    controls.target.set(0, 0, 0);
    controls.update();

    // Raycaster for region picking
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    function onPointerDown(e) {
      const rect = renderer.domElement.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      stateRef.current.pointerDownPos = { x: clientX, y: clientY };
    }

    function onPointerUp(e) {
      const down = stateRef.current.pointerDownPos;
      if (!down) return;
      const clientX = e.changedTouches ? e.changedTouches[0].clientX : e.clientX;
      const clientY = e.changedTouches ? e.changedTouches[0].clientY : e.clientY;
      const dx = Math.abs(clientX - down.x);
      const dy = Math.abs(clientY - down.y);
      // Only fire click if pointer barely moved (not a drag)
      if (dx < 8 && dy < 8) {
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObject(mesh);
        if (hits.length > 0) {
          const faceIndex = Math.floor(hits[0].faceIndex / 1); // each face = 1 Three.js face
          onRegionClick(regionIds[faceIndex]);
        }
      }
    }

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('touchstart', onPointerDown, { passive: true });
    renderer.domElement.addEventListener('touchend', onPointerUp);

    // Animation loop
    let animId;
    function animate() {
      animId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    }
    animate();

    // Resize
    function onResize() {
      const w2 = mount.clientWidth;
      const h2 = mount.clientHeight;
      camera.aspect = w2 / h2;
      camera.updateProjectionMatrix();
      renderer.setSize(w2, h2);
    }
    const ro = new ResizeObserver(onResize);
    ro.observe(mount);

    stateRef.current = {
      renderer, scene, camera, controls, mesh, geometry, material, raycaster, ro, animId,
    };

    return () => {
      cancelAnimationFrame(animId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('touchstart', onPointerDown);
      renderer.domElement.removeEventListener('touchend', onPointerUp);
      renderer.dispose();
      geometry.dispose();
      material.dispose();
      mount.removeChild(renderer.domElement);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flatVerts, regionIds, regionCount]);

  // Update colors when they change (no full rebuild)
  useEffect(() => {
    const { geometry } = stateRef.current;
    if (!geometry || !regionIds) return;
    buildColorBuffer(geometry, regionIds, colors, selectedRegion);
    geometry.attributes.color.needsUpdate = true;
  }, [colors, selectedRegion, regionIds, buildColorBuffer]);

  return (
    <div
      ref={mountRef}
      className="w-full h-full"
      style={{ touchAction: 'none' }}
    />
  );
}
