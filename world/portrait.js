// A still picture of somebody in 3D, drawn into any 2D canvas with the game's own renderer.
import * as THREE from 'three';
import { Person } from './art.js';
import { renderer } from './engine.js';

const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 0.1, 40), sun = new THREE.DirectionalLight('#fff0d0', 2.5);
sun.position.set(-3, 5, 8); scene.add(new THREE.HemisphereLight('#e8f0ff', '#8a7a9a', 1.9), sun);

// part: 'all' for head to toe, 'weapon' for whatever they fight with
export function portrait(cv, id, look, part = 'all', bg = '#4a3a6e') {
  const p = new Person(id, look), held = !!p.tool, k = 1 / p.size, legs = part === 'weapon' && id === 'jordan', head = part === 'weapon' && id === 'brooks';
  for (let i = 0; i < 30; i++) p.pose(0.05, 0.4, { speed: 0, spikeT: -1, set: part === 'weapon' ? { ar: -1.15, arz: -0.5, fr: -0.7, ...(held ? {} : { al: -1.15, alz: 0.5, fl: -0.7 }) } : { ar: -0.5, arz: -0.45, fr: -0.7, alz: 0.25 } });
  p.root.scale.setScalar(k); p.root.rotation.y = part === 'weapon' ? 0.1 : 0.3; scene.add(p.root); p.root.updateMatrixWorld(true); scene.background = new THREE.Color(bg);
  const box = new THREE.Box3().setFromObject(part !== 'weapon' ? p.root : held ? p.tool : legs ? p.shinR : head ? p.head : p.torso); if (legs) box.expandByObject(p.shinL);
  const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()), R = renderer, pr = R.getPixelRatio(), w = Math.min(cv.width, R.domElement.width), h = Math.min(cv.height, R.domElement.height);
  cam.aspect = w / h; cam.updateProjectionMatrix(); const d = Math.max(s.y, s.x / cam.aspect) * 1.12 / 2 / Math.tan(12 * Math.PI / 180) + s.z / 2; cam.position.set(c.x, c.y + d * 0.08, c.z + d); cam.lookAt(c);
  R.setViewport(0, 0, w / pr, h / pr); R.setScissor(0, 0, w / pr, h / pr); R.setScissorTest(true); R.render(scene, cam);
  const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(R.domElement, 0, R.domElement.height - h, w, h, 0, 0, cv.width, cv.height);
  R.setScissorTest(false); R.setViewport(0, 0, R.domElement.width / pr, R.domElement.height / pr);
  scene.remove(p.root); p.root.traverse(o => { if (o.geometry) o.geometry.dispose(); });
}
