import * as THREE from '../../assets/vendor/three.module.js';
import { DRACOLoader } from '../../assets/vendor/porsche/loaders/DRACOLoader.js';
import { GLTFLoader } from '../../assets/vendor/porsche/loaders/GLTFLoader.js';
import { HDRLoader } from '../../assets/vendor/porsche/loaders/HDRLoader.js';

const asset = (path) => new URL('../vendor/porsche/' + path, import.meta.url).href;

function swirlMap() {
  const canvas = document.createElement('canvas');
  const size = (canvas.width = canvas.height = 1024);
  const context = canvas.getContext('2d');
  context.fillStyle = '#000';
  context.fillRect(0, 0, size, size);

  let state = 12091;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  for (let mark = 0; mark < 4700; mark++) {
    const x = random() * size;
    const y = random() * size;
    const start = random() * Math.PI * 2;
    context.beginPath();
    context.strokeStyle = 'rgba(255,255,255,' + (0.05 + random() * 0.28) + ')';
    context.lineWidth = 0.55 + random() * 0.9;
    context.arc(x, y, 4 + random() * 36, start, start + 0.35 + random() * 1.33);
    context.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 4;
  return texture;
}

function paintVariants() {
  const polished = new THREE.MeshPhysicalMaterial({
    name: 'Sapphire metallic',
    color: 0x1240a0,
    metalness: 0.66,
    roughness: 0.24,
    clearcoat: 1,
    clearcoatRoughness: 0.105,
    envMapIntensity: 1,
  });
  const satin = polished.clone();
  satin.name = 'Sapphire metallic satin';
  satin.roughness = 0.33;
  satin.clearcoat = 0.62;
  satin.clearcoatRoughness = 0.2;
  satin.envMapIntensity = 0.94;

  const worn = polished.clone();
  worn.name = 'Sapphire metallic before correction';
  worn.color.set(0x3c568e);
  worn.metalness = 0.38;
  worn.roughness = 0.49;
  worn.clearcoat = 0.29;
  worn.clearcoatRoughness = 0.39;
  const swirls = swirlMap();
  worn.onBeforeCompile = (shader) => {
    shader.uniforms.swirlMap = { value: swirls };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 paintPosition;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\npaintPosition = (modelMatrix * vec4(position, 1.0)).xyz;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform sampler2D swirlMap;\nvarying vec3 paintPosition;',
      )
      .replace(
        '#include <color_fragment>',
        [
          '#include <color_fragment>',
          'vec2 swirlUV = vec2(paintPosition.x * .85 + paintPosition.y * .37 + .5, paintPosition.z * .19 + .5);',
          'float swirl = texture2D(swirlMap, fract(swirlUV)).r;',
          'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.29, .38, .55), swirl * .37);',
        ].join('\n'),
      );
  };
  const coated = polished.clone();
  coated.name = 'Sapphire metallic with ceramic coating';
  coated.color.set(0x103994);
  coated.roughness = 0.16;
  coated.clearcoatRoughness = 0.042;
  coated.envMapIntensity = 1.16;
  return { satin, polished, worn, coated };
}

export async function coupe() {
  const decoder = new DRACOLoader().setDecoderPath(asset('libs/draco/gltf/')).setWorkerLimit(2);
  let imported;
  try {
    imported = (await new GLTFLoader().setDRACOLoader(decoder).loadAsync(asset('porsche-911.glb'))).scene;
  } finally {
    decoder.dispose();
  }

  const finishes = paintVariants();
  const painted = [];
  imported.traverse((object) => {
    if (!object.isMesh) return;
    const material = object.material;
    switch (material.name) {
      case 'Material':
        // The source's presentation plane displays credits beside the car.
        // The page provides those credits as readable, linked text.
        if (object.name === 'Plane_0') object.visible = false;
        break;
      case 'coat':
        // The original uses a second shell for varnish. The PBR body material now supplies it.
        object.visible = false;
        break;
      case 'paint':
        painted.push(object);
        object.material = finishes.satin;
        break;
      case 'window':
        material.opacity = 0.59;
        material.roughness = 0.18;
        material.clearcoatRoughness = 0.14;
        break;
      case 'lights':
        material.transmission = 0;
        material.opacity = 0.42;
        break;
      default:
        break;
    }
  });
  if (!painted.length) throw new Error('Model Porsche nie zawiera materiału karoserii.');

  const car = new THREE.Group();
  imported.rotation.y = Math.PI;
  car.add(imported);
  const bounds = new THREE.Box3();
  const partBounds = new THREE.Box3();
  imported.updateMatrixWorld(true);
  imported.traverseVisible((object) => {
    if (object.isMesh) bounds.union(partBounds.setFromObject(object, true));
  });
  const center = bounds.getCenter(new THREE.Vector3());
  imported.position.set(-center.x, -bounds.min.y, -center.z);
  car.scale.setScalar(4.6 / (bounds.max.z - bounds.min.z));

  let currentFinish = 'satin';
  return {
    car,
    setPaint(finish) {
      if (finish === currentFinish) return;
      currentFinish = finish;
      for (const panel of painted) panel.material = finishes[finish];
    },
  };
}

function addContactShadow(scene) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const context = canvas.getContext('2d');

  function shade(x, y, width, length, opacity) {
    context.save();
    context.translate(x, y);
    context.scale(width, length);
    const gradient = context.createRadialGradient(0, 0, 0.13, 0, 0, 1);
    gradient.addColorStop(0, 'rgba(15,26,47,' + opacity + ')');
    gradient.addColorStop(0.52, 'rgba(15,26,47,' + opacity * 0.66 + ')');
    gradient.addColorStop(1, 'rgba(15,26,47,0)');
    context.fillStyle = gradient;
    context.fillRect(-1, -1, 2, 2);
    context.restore();
  }

  shade(128, 261, 120, 239, 0.26);
  shade(128, 254, 88, 206, 0.28);
  for (const x of [70, 186]) {
    for (const y of [142, 367]) shade(x, y, 24, 35, 0.39);
  }
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.55, 5.85),
    new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(canvas),
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.002;
  scene.add(shadow);
}

export async function lighting(scene) {
  const key = new THREE.DirectionalLight(0xfff4e8, 1.65);
  key.position.set(-3.8, 5.5, -4.5);
  scene.add(key, new THREE.HemisphereLight(0xe9f1ff, 0x69768c, 0.65));
  addContactShadow(scene);
  try {
    const hdr = await new HDRLoader().loadAsync(asset('studio_small_09.hdr'));
    hdr.mapping = THREE.EquirectangularReflectionMapping;
    scene.environment = hdr;
    scene.environmentIntensity = 0.9;
    scene.environmentRotation.y = -0.72;
  } catch (error) {
    console.warn('Podgląd 3D korzysta z zapasowego oświetlenia.', error);
  }
}
