import * as THREE from 'three';

export interface VhsUniforms {
  [uniform: string]: THREE.IUniform<unknown>;
  tDiffuse: THREE.IUniform<THREE.Texture | null>;
  uTime: THREE.IUniform<number>;
  uResolution: THREE.IUniform<THREE.Vector2>;
  uGrain: THREE.IUniform<number>;
  uTrackingTear: THREE.IUniform<number>;
  uNightVision: THREE.IUniform<number>;
  uFlash: THREE.IUniform<number>;
  uZoom: THREE.IUniform<number>;
  uBlackout: THREE.IUniform<number>;
  uSanityWarp: THREE.IUniform<number>;
  uLockerSlits: THREE.IUniform<number>;
}

const VHS_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const VHS_FRAGMENT_SHADER = `
  precision highp float;

  uniform sampler2D tDiffuse;
  uniform float uTime;
  uniform vec2 uResolution;
  uniform float uGrain;
  uniform float uTrackingTear;
  uniform float uNightVision;
  uniform float uFlash;
  uniform float uZoom;
  uniform float uBlackout;
  uniform float uSanityWarp;
  uniform float uLockerSlits;

  varying vec2 vUv;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  vec2 barrelDistort(vec2 uv, float amt) {
    vec2 cc = uv - 0.5;
    float r2 = dot(cc, cc);
    return uv + cc * r2 * amt;
  }

  void main() {
    float sanityPulse = sin(uTime * 3.4) * 0.03 * uSanityWarp;
    vec2 uv = barrelDistort(vUv, 0.16 + 0.04 * (uZoom - 1.0) + sanityPulse);

    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
      gl_FragColor = vec4(0.015, 0.015, 0.015, 1.0);
      return;
    }

    // Panic peripheral distortion when sanity drops
    float edgeFactor = length(uv - 0.5) * 2.0;
    uv.y = clamp(uv.y + sin(uv.x * 16.0 + uTime * 4.5) * 0.008 * uSanityWarp * edgeFactor, 0.001, 0.999);

    // VHS horizontal tracking tear & tape wobble
    float tearBandPos = fract(uTime * 0.17);
    float tearBand = smoothstep(0.08, 0.0, abs(uv.y - tearBandPos));
    float rowJitter = (hash(vec2(floor(uv.y * 190.0), floor(uTime * 24.0))) - 0.5);

    float effectiveTear = max(uTrackingTear, uSanityWarp * 0.25);
    float wobble = sin(uv.y * 28.0 + uTime * 9.0) * (0.0012 + uSanityWarp * 0.003);
    float tearOffset = rowJitter * (0.002 + effectiveTear * 0.065)
                     + tearBand * sin(uTime * 60.0) * (0.004 + effectiveTear * 0.08);
    uv.x = clamp(uv.x + wobble + tearOffset, 0.001, 0.999);

    // Bottom tape head switching noise bar
    float bottomHeadBar = smoothstep(0.045, 0.0, uv.y);
    uv.x = clamp(uv.x + bottomHeadBar * (hash(vec2(uv.y * 50.0, uTime * 30.0)) - 0.5) * 0.04, 0.001, 0.999);

    // Luma ghosting widens during panic/hallucinations
    float ghostSpread = 0.0045 + uSanityWarp * 0.014;
    vec3 colC = texture2D(tDiffuse, uv).rgb;
    vec3 colL = texture2D(tDiffuse, vec2(max(0.0, uv.x - ghostSpread), uv.y)).rgb;
    vec3 colR = texture2D(tDiffuse, vec2(min(1.0, uv.x + ghostSpread * 0.7), uv.y)).rgb;

    float lumC = dot(colC, vec3(0.299, 0.587, 0.114));
    float lumL = dot(colL, vec3(0.299, 0.587, 0.114));
    float lumR = dot(colR, vec3(0.299, 0.587, 0.114));
    float luma = lumC * (0.7 - uSanityWarp * 0.15) + lumL * (0.2 + uSanityWarp * 0.1) + lumR * (0.1 + uSanityWarp * 0.05);

    if (uNightVision > 0.5) {
      luma = pow(clamp(luma * 2.85 + 0.055, 0.0, 1.0), 0.76);
    } else {
      float blackFloor = smoothstep(0.005, 0.036, luma);
      luma = clamp((luma - 0.005) / 0.88, 0.0, 1.0);
      luma = pow(luma, 0.70) * blackFloor;
    }

    // Horizontal scanlines
    float scanline = sin(uv.y * uResolution.y * 1.45) * 0.5 + 0.5;
    luma *= mix(0.86, 1.04, scanline);

    // VHS magnetic grain & snow
    float grainVal = hash(uv * vec2(420.0, 315.0) + fract(uTime * 19.3) * 100.0) - 0.5;
    float grainStrength = (0.085 + uNightVision * 0.09 + effectiveTear * 0.22) * uGrain;
    luma += grainVal * grainStrength;

    // Tracking snow line bursts
    float snowMask = step(0.985 - effectiveTear * 0.18, hash(vec2(floor(uv.y * 240.0), floor(uTime * 35.0))));
    float snowDot = step(0.65, hash(uv * 500.0 + uTime * 40.0));
    luma = mix(luma, 0.92, snowMask * snowDot * (0.35 + effectiveTear * 0.65));

    // Lens & panic tunnel vignette
    vec2 vigCoord = vUv - 0.5;
    float vigDist = length(vigCoord);
    float vigOuter = 0.94 - uNightVision * 0.1 - uSanityWarp * 0.28;
    float vig = smoothstep(vigOuter, 0.26, vigDist);
    luma *= mix(0.24, 1.0, vig);

    // Hiding locker viewing slits overlay
    if (uLockerSlits > 0.01) {
      float slitBand = abs(fract(vUv.y * 9.0) - 0.5);
      float slitOpen = smoothstep(0.16, 0.08, slitBand) * step(0.28, vUv.y) * step(vUv.y, 0.72);
      float centerFrame = step(0.22, vUv.x) * step(vUv.x, 0.78);
      float mask = mix(1.0, slitOpen * centerFrame + 0.04, uLockerSlits);
      luma *= mask;
    }

    // Jumpscare flash & blackout fade
    luma = mix(luma, 1.0 - luma * 0.2, clamp(uFlash, 0.0, 1.0));
    luma *= (1.0 - clamp(uBlackout, 0.0, 1.0));

    luma = clamp(luma, 0.0, 1.0);
    gl_FragColor = vec4(vec3(luma), 1.0);
  }
`;

export class VhsRenderPipeline {
  public readonly renderTarget: THREE.WebGLRenderTarget;
  private readonly postScene: THREE.Scene;
  private readonly postCamera: THREE.OrthographicCamera;
  private readonly postMaterial: THREE.ShaderMaterial;
  public readonly uniforms: VhsUniforms;
  private internalWidth = 426;
  private internalHeight = 320;

  constructor(aspect: number) {
    this.updateInternalSize(aspect);

    this.renderTarget = new THREE.WebGLRenderTarget(this.internalWidth, this.internalHeight, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.NearestFilter,
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
      depthBuffer: true,
    });

    this.uniforms = {
      tDiffuse: { value: this.renderTarget.texture },
      uTime: { value: 0 },
      uResolution: { value: new THREE.Vector2(this.internalWidth, this.internalHeight) },
      uGrain: { value: 0.75 },
      uTrackingTear: { value: 0.05 },
      uNightVision: { value: 0 },
      uFlash: { value: 0 },
      uZoom: { value: 1.0 },
      uBlackout: { value: 0 },
      uSanityWarp: { value: 0 },
      uLockerSlits: { value: 0 },
    };

    this.postMaterial = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: VHS_VERTEX_SHADER,
      fragmentShader: VHS_FRAGMENT_SHADER,
      depthTest: false,
      depthWrite: false,
    });

    const quadGeo = new THREE.PlaneGeometry(2, 2);
    const quadMesh = new THREE.Mesh(quadGeo, this.postMaterial);
    this.postScene = new THREE.Scene();
    this.postScene.add(quadMesh);
    this.postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }

  public updateInternalSize(aspect: number): void {
    const targetH = 300;
    const targetW = Math.max(320, Math.min(560, Math.round(targetH * aspect)));
    if (targetW !== this.internalWidth || targetH !== this.internalHeight) {
      this.internalWidth = targetW;
      this.internalHeight = targetH;
      if (this.renderTarget) {
        this.renderTarget.setSize(targetW, targetH);
      }
      if (this.uniforms) {
        this.uniforms.uResolution.value.set(targetW, targetH);
      }
    }
  }

  public render(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera
  ): void {
    renderer.setRenderTarget(this.renderTarget);
    renderer.clear();
    renderer.render(scene, camera);

    renderer.setRenderTarget(null);
    renderer.render(this.postScene, this.postCamera);
  }

  public dispose(): void {
    this.renderTarget.dispose();
    this.postMaterial.dispose();
  }
}
