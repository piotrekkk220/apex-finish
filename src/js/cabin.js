import * as THREE from '../../assets/vendor/three.module.js';
import { GLTFLoader } from '../../assets/vendor/porsche/loaders/GLTFLoader.js';
import { HDRLoader } from '../../assets/vendor/porsche/loaders/HDRLoader.js';

const materials = {
  carpet: { pattern: /carpet/, tint: 0.72, roughness: 0.88, haze: 'vec3(.20,.163,.121)' },
  leather: {
    pattern: /seat_leather|steering_leather|door_[lr]_leather$/,
    tint: 0.77,
    roughness: 0.56,
    haze: 'vec3(.255,.19,.132)',
  },
  trim: {
    pattern:
      /body_(interior|leather_trim|leather$|rubber)|door_[lr]_(interior|leather_trim|plastic)|steering_interior/,
    tint: 0.55,
    roughness: 0.47,
    haze: 'vec3(.19,.178,.161)',
  },
  gloss: {
    pattern: /body_(gloss_black|carbon|screen_cover)|steering_gloss_black/,
    tint: 0.67,
    roughness: 0.25,
    haze: 'vec3(.15,.16,.17)',
  },
};

const dustPatterns = {
  carpet: `vec2 p = vec2(abs(cabinPoint.x), cabinPoint.z + cabinPoint.y * .32);
        float patches = max(dirtPatch(p, vec2(.37,-.50), vec2(.22,.38)), dirtPatch(p, vec2(.26,-.19), vec2(.15,.26)));
        float dust = .09 + patches * (.45 + .40 * cabinNoise(p * 79.0));
        float gritDebris = step(.972, grit(floor(p * 560.0))) * patches;`,
  leather: `vec2 p = vec2(abs(cabinPoint.x), cabinPoint.z + cabinPoint.y * .32);
        float patches = max(dirtPatch(p, vec2(.39,.17), vec2(.17,.28)), dirtPatch(p, vec2(.41,.70), vec2(.11,.23)));
        float dust = .06 + patches * (.35 + .48 * cabinNoise(p * 66.0));
        float gritDebris = step(.986, grit(floor(p * 580.0))) * patches;`,
  trim: `vec2 p = vec2(cabinPoint.z + cabinPoint.y * .65, cabinPoint.x + cabinPoint.y * .37);
        float handMarks = smoothstep(.47, .83, cabinNoise(p * vec2(14.,42.)) * .61 + cabinNoise(p * 7.0) * .39);
        float dust = .18 + .19 * cabinNoise(p * 13.0) + handMarks * .25;
        float gritDebris = step(.978, grit(floor(p * 410.0))) * .24;`,
  gloss: `vec2 p = vec2(cabinPoint.z + cabinPoint.y * .44, cabinPoint.x + cabinPoint.y * .53);
        float oilyFilm = smoothstep(.38, .78, cabinNoise(p * 16.0) * .57 + cabinNoise(p * vec2(16.,105.)) * .43);
        float dust = .15 + oilyFilm * .52;
        float gritDebris = step(.987, grit(floor(p * 480.))) * .28;`,
};

function beforeMaterial(original, surface) {
  const dusty = original.clone();
  dusty.roughness = Math.min(0.95, materials[surface].roughness + 0.31);
  if (dusty.isMeshPhysicalMaterial) dusty.clearcoatRoughness = 0.62;
  dusty.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 cabinPoint;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ncabinPoint = (modelMatrix * vec4(position, 1.0)).xyz;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 cabinPoint;
float grit(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float cabinNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(grit(i), grit(i + vec2(1.,0.)), u.x),
        mix(grit(i + vec2(0.,1.)), grit(i + vec2(1.,1.)), u.x), u.y);
}
float dirtPatch(vec2 p, vec2 center, vec2 extent) {
    vec2 d = (p - center) / extent;
    return 1.0 - smoothstep(.16, 1.02, length(d) + cabinNoise(p * 18.0) * .34);
}`,
      )
      .replace(
        '#include <color_fragment>',
        [
          '#include <color_fragment>',
          dustPatterns[surface],
          'diffuseColor.rgb = mix(diffuseColor.rgb, ' +
            materials[surface].haze +
            ', clamp(dust * .67 + gritDebris * .32, 0.0, .66));',
        ].join('\n'),
      );
  };
  dusty.customProgramCacheKey = () => 'cabin-dust-' + surface;
  return dusty;
}

export async function buildCabin(exteriorEnvironment) {
  const asset = (name) => new URL('../vendor/cabin-model/' + name, import.meta.url).href;
  const [model, hdr, ambientOcclusion] = await Promise.all([
    new GLTFLoader().loadAsync(asset('turbo-s-cabin.glb')),
    new HDRLoader().loadAsync(asset('studio_wizja_03.hdr')).catch(() => null),
    new THREE.TextureLoader().loadAsync(asset('interior-ao.jpg')).catch(() => null),
  ]);
  if (hdr) hdr.mapping = THREE.EquirectangularReflectionMapping;
  if (ambientOcclusion) {
    ambientOcclusion.flipY = false;
    ambientOcclusion.anisotropy = 4;
    ambientOcclusion.needsUpdate = true;
  }

  const environment = hdr || exteriorEnvironment;
  const scene = new THREE.Scene();
  scene.background = environment || new THREE.Color(0xc8d3df);
  scene.backgroundIntensity = 0.55;
  scene.backgroundBlurriness = 0.34;
  scene.backgroundRotation.y = -0.55;
  scene.environment = environment;
  scene.environmentIntensity = 0.72;
  scene.environmentRotation.y = -0.55;
  scene.add(model.scene);

  const finishes = [];
  model.scene.traverse((object) => {
    if (!object.isMesh) return;
    const original = object.material;
    object.receiveShadow = !original.transparent;
    object.castShadow =
      !original.transparent &&
      /carpet|seat_|steering_|body_(interior|leather)|door_[lr]_(leather|interior)/.test(object.name);
    if (original.transparent) original.depthWrite = false;
    if (original.map) original.map.anisotropy = 4;
    if (original.normalMap) original.normalMap.anisotropy = 4;
    if (ambientOcclusion && original.map?.name === 'interior-color.jpg') {
      original.aoMap = ambientOcclusion;
      original.aoMapIntensity = 0.82;
    }
    const treatment = Object.entries(materials).find(([, { pattern }]) => pattern.test(object.name));
    if (!treatment) return;

    const [surface, { tint, roughness }] = treatment;
    const clean = original.clone();
    clean.color.multiplyScalar(tint);
    clean.roughness = roughness;
    if (surface === 'trim' && clean.isMeshPhysicalMaterial) clean.clearcoat *= 0.35;
    finishes.push({ object, clean, dusty: beforeMaterial(original, surface) });
  });
  if (!finishes.length) throw new Error('Model kabiny nie zawiera materiałów do porównania.');

  const key = new THREE.DirectionalLight(0xfff1de, 1.04);
  key.position.set(0.9, 2.4, 0.45);
  const fill = new THREE.DirectionalLight(0xbcd9ff, 0.76);
  fill.position.set(-1.3, 2.1, -0.65);
  const cabinLight = new THREE.SpotLight(0xffeee0, 7.4, 2, Math.PI / 3, 0.88);
  cabinLight.position.set(0.51, 1.22, 0.39);
  cabinLight.target.position.set(-0.37, 0.45, -0.18);
  cabinLight.castShadow = true;
  cabinLight.shadow.mapSize.set(1024, 1024);
  cabinLight.shadow.camera.near = 0.06;
  cabinLight.shadow.camera.far = 2;
  cabinLight.shadow.bias = -0.0004;
  cabinLight.shadow.normalBias = 0.006;
  cabinLight.shadow.radius = 3;
  scene.add(key, fill, cabinLight, cabinLight.target, new THREE.HemisphereLight(0xe5f0ff, 0x7b7f85, 0.66));

  scene.updateMatrixWorld(true);
  scene.matrixWorldAutoUpdate = false;
  let currentFinish;
  const camera = new THREE.PerspectiveCamera(63, 1, 0.025, 25);
  const focus = new THREE.Vector3(-0.26, 0.64, -0.2);
  return {
    scene,
    camera,
    updateCamera(aspect, progress) {
      camera.aspect = aspect;
      camera.fov = aspect < 1 ? 76 : 64;
      camera.position.set(
        THREE.MathUtils.lerp(1.02, 0.59, progress),
        THREE.MathUtils.lerp(1.13, 1.12, progress),
        THREE.MathUtils.lerp(0.38, 0.23, progress),
      );
      camera.lookAt(focus);
      camera.updateProjectionMatrix();
    },
    setFinish(finish) {
      if (finish === currentFinish) return;
      currentFinish = finish;
      for (const { object, clean, dusty } of finishes) {
        object.material = finish === 'interior-before' ? dusty : clean;
      }
    },
  };
}
