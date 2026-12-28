import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import './DentalScene3D.css';

function createMolarCrownGeometry() {
  const geo = new THREE.SphereGeometry(1, 72, 56);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i += 1) {
    v.fromBufferAttribute(pos, i);
    const { x, y, z } = v;

    // Rounded-square horizontal profile for a realistic molar crown
    const angle = Math.atan2(z, x);
    const squareFactor = 1 + 0.11 * Math.cos(4 * angle);
    let nx = x * squareFactor * 1.02;
    let nz = z * squareFactor * 0.94;
    let ny = y * 0.78;

    // Occlusal surface (top): 4 anatomical cusps + central fossa depression
    if (y > 0) {
      const radial = Math.sqrt(x * x + z * z);
      const cuspWave = Math.sin(angle * 2) * Math.sin(angle * 2);
      const cuspLift = 0.22 * cuspWave * Math.pow(radial, 1.35);
      const centralFossa = -0.16 * Math.exp(-radial * radial * 5.2);
      ny += (cuspLift + centralFossa) * Math.min(1, y * 1.6);
    } else {
      // Cervical neck taper near the base of the crown
      const taper = 1 - 0.16 * Math.pow(Math.abs(y), 1.4);
      nx *= taper;
      nz *= taper;
      ny *= 0.85;
    }

    pos.setXYZ(i, nx, ny, nz);
  }

  geo.computeVertexNormals();
  return geo;
}

function createTaperedRootGeometry(xOffset, zOffset, splayX) {
  const points = [
    new THREE.Vector3(xOffset * 0.65, -0.35, zOffset * 0.65),
    new THREE.Vector3(xOffset * 0.95 + splayX * 0.2, -0.82, zOffset * 0.9),
    new THREE.Vector3(xOffset * 1.05 + splayX * 0.45, -1.28, zOffset * 0.85),
    new THREE.Vector3(xOffset * 0.9 + splayX * 0.6, -1.56, zOffset * 0.7),
  ];
  const curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, 28, 0.34, 24, false);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i += 1) {
    v.fromBufferAttribute(pos, i);
    // Taper radius smoothly toward root apex
    const t = Math.min(1, Math.max(0, (-0.35 - v.y) / 1.25));
    const center = curve.getPointAt(t);
    const scale = 1 - 0.78 * Math.pow(t, 1.15);
    v.sub(center).multiplyScalar(scale).add(center);
    pos.setXYZ(i, v.x, v.y, v.z);
  }

  geo.computeVertexNormals();
  return geo;
}

export default function DentalScene3D() {
  const containerRef = useRef(null);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return undefined;
    }

    const width = Math.max(240, container.clientWidth);
    const height = Math.max(220, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    renderer.domElement.className = 'dental-scene-canvas';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 50);
    camera.position.set(0, 0.35, 6.2);

    // Studio Lighting
    const hemiLight = new THREE.HemisphereLight('#F7F5EE', '#091E17', 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFFDF7', 2.2);
    keyLight.position.set(3.5, 4.8, 4.2);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const sageRimLight = new THREE.PointLight('#6EE7B7', 2.6, 12);
    sageRimLight.position.set(-3.4, 1.4, -2.2);
    scene.add(sageRimLight);

    const champagneLight = new THREE.PointLight('#E7C992', 1.8, 10);
    champagneLight.position.set(2.8, -1.6, 2.2);
    scene.add(champagneLight);

    // Root Group for Parallax & Floating
    const heroGroup = new THREE.Group();
    heroGroup.position.y = 0.25;
    scene.add(heroGroup);

    // Enamel Material
    const enamelMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#F7F4EB'),
      roughness: 0.16,
      metalness: 0.03,
      clearcoat: 0.92,
      clearcoatRoughness: 0.09,
      reflectivity: 0.9,
    });

    const toothGroup = new THREE.Group();
    const crownGeo = createMolarCrownGeometry();
    const crownMesh = new THREE.Mesh(crownGeo, enamelMaterial);
    crownMesh.castShadow = true;
    crownMesh.receiveShadow = true;
    toothGroup.add(crownMesh);

    // Anatomical Roots (2 buccal + 1 palatal)
    const rootGeos = [
      createTaperedRootGeometry(-0.42, 0.26, -0.18),
      createTaperedRootGeometry(0.42, 0.26, 0.18),
      createTaperedRootGeometry(0.0, -0.38, 0.0),
    ];
    rootGeos.forEach((rGeo) => {
      const rMesh = new THREE.Mesh(rGeo, enamelMaterial);
      rMesh.castShadow = true;
      rMesh.receiveShadow = true;
      toothGroup.add(rMesh);
    });

    toothGroup.rotation.x = 0.18;
    toothGroup.rotation.z = -0.08;
    heroGroup.add(toothGroup);

    // Floating Orbital Rings
    const sageRingGeo = new THREE.TorusGeometry(1.75, 0.018, 16, 96);
    const sageRingMat = new THREE.MeshStandardMaterial({
      color: '#6EE7B7',
      roughness: 0.25,
      metalness: 0.7,
      transparent: true,
      opacity: 0.65,
    });
    const sageRing = new THREE.Mesh(sageRingGeo, sageRingMat);
    sageRing.rotation.set(Math.PI / 2.35, 0.22, 0);
    heroGroup.add(sageRing);

    const goldRingGeo = new THREE.TorusGeometry(2.08, 0.014, 16, 96);
    const goldRingMat = new THREE.MeshStandardMaterial({
      color: '#E5C890',
      roughness: 0.22,
      metalness: 0.85,
      transparent: true,
      opacity: 0.52,
    });
    const goldRing = new THREE.Mesh(goldRingGeo, goldRingMat);
    goldRing.rotation.set(Math.PI / 2.6, -0.32, 0.18);
    heroGroup.add(goldRing);

    // Subtle Floating Accent Spheres
    const orbGeo = new THREE.SphereGeometry(0.065, 20, 20);
    const orbMat = new THREE.MeshStandardMaterial({
      color: '#A7F3D0',
      roughness: 0.2,
      metalness: 0.4,
    });
    const orb1 = new THREE.Mesh(orbGeo, orbMat);
    orb1.position.set(1.65, 0.75, 0.4);
    heroGroup.add(orb1);

    const orb2 = new THREE.Mesh(orbGeo, goldRingMat);
    orb2.scale.setScalar(0.75);
    orb2.position.set(-1.55, -0.45, 0.65);
    heroGroup.add(orb2);

    // Soft Shadow Plane
    const shadowGeo = new THREE.CircleGeometry(2.2, 48);
    const shadowMat = new THREE.ShadowMaterial({ opacity: 0.28 });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -1.78;
    shadowPlane.receiveShadow = true;
    scene.add(shadowPlane);

    // Mouse Parallax
    const pointer = { x: 0, y: 0 };
    const handlePointerMove = (e) => {
      const rect = container.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointer.y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    container.addEventListener('pointermove', handlePointerMove);

    // Resize Observer
    const handleResize = () => {
      if (!container) return;
      const w = Math.max(200, container.clientWidth);
      const h = Math.max(200, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = null;
    const clock = new THREE.Clock();

    const renderFrame = () => {
      const elapsed = clock.getElapsedTime();

      if (!prefersReducedMotion) {
        toothGroup.rotation.y = elapsed * 0.32;
        heroGroup.position.y = 0.22 + Math.sin(elapsed * 1.15) * 0.08;
        sageRing.rotation.z = elapsed * 0.14;
        goldRing.rotation.z = -elapsed * 0.1;
        orb1.position.y = 0.75 + Math.sin(elapsed * 1.5) * 0.1;
        orb2.position.y = -0.45 + Math.cos(elapsed * 1.3) * 0.09;

        // Smooth mouse parallax
        heroGroup.rotation.y += (pointer.x * 0.22 - heroGroup.rotation.y) * 0.05;
        heroGroup.rotation.x += (pointer.y * 0.12 - heroGroup.rotation.x) * 0.05;
      }

      renderer.render(scene, camera);
      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      container.removeEventListener('pointermove', handlePointerMove);
      resizeObserver.disconnect();

      crownGeo.dispose();
      rootGeos.forEach((g) => g.dispose());
      enamelMaterial.dispose();
      sageRingGeo.dispose();
      sageRingMat.dispose();
      goldRingGeo.dispose();
      goldRingMat.dispose();
      orbGeo.dispose();
      orbMat.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      renderer.dispose();
    };
  }, []);

  if (webglFailed) {
    return (
      <div className="dental-scene-wrap">
        <div className="dental-scene-fallback" role="img" aria-label="DentaCare 3D Clinic Emblem">
          <svg
            width="54"
            height="54"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#6EE7B7"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M7 3C4.8 3 3 4.8 3 7c0 2.5 1.2 4.3 2 6.8.7 2.2 1.2 5.2 2.8 5.2 1.1 0 1.6-1.8 2.2-3.4.4-1 1.6-1 2 0 .6 1.6 1.1 3.4 2.2 3.4 1.6 0 2.1-3 2.8-5.2.8-2.5 2-4.3 2-6.8 0-2.2-1.8-4-4-4-1.3 0-2.4.6-3 1.4C11.4 3.6 10.3 3 9 3H7z" />
          </svg>
          <div className="dental-scene-fallback-title">DentaCare Studio</div>
          <div className="dental-scene-fallback-sub">Precision Dental Management</div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="dental-scene-wrap"
      aria-label="Interactive 3D dental molar visualization"
    />
  );
}
