/*
 * Karşılama sahnesinin GLSL gölgelendiricileri. Çizimi stage-curtain.ts yönetir.
 * Dünya birimleri: sahnenin yüksekliği 1, genişliği "aspect"; y yukarı, z izleyiciye doğrudur.
 */

/** Farbaladaki (üst perde) kıvrım sayısı; geometri ve gölgelendirme aynı sayıyı kullanır. */
export const SWAG_FOLDS = 5;

/** Perde ve farbala: konum(3) + normal(3) + kumaş koordinatı(2). */
export const CLOTH_VERTEX = `
  attribute vec3 aPos; attribute vec3 aN; attribute vec2 aF;
  uniform float uAspect, uDist, uKind, uValance, uTime, uSway;
  varying vec3 vPos, vN; varying vec2 vF;
  void main() {
    vec3 pos = aPos;
    if (uKind > 0.5) {                                // farbala: perde açılırken kalkan havayla etekleri ve saçağı hafifçe salınır
      float hang = clamp((1.0 - aPos.y) / uValance, 0.0, 1.4); hang *= hang;
      float phase = uTime * 2.2 + aPos.x * 2.4;
      pos.x += uSway * hang * sin(phase); pos.z += uSway * hang * 1.6 * cos(phase * 0.83 + 1.0);
    }
    vPos = pos; vN = aN; vF = aF;
    float w = (uDist - pos.z) / uDist;                // z = 0 düzlemi tuvali tam doldurur
    gl_Position = vec4(pos.x / (uAspect * 0.5), (pos.y - 0.5) * 2.0, -pos.z * 1.5 * w, w);
  }
`;

/**
 * Kadife gölgelendirmesi. uKind 0 = yan perdeler, 1 = farbala; farbalada kumaş koordinatının y'si parçayı söyler:
 * 0–SWAG_FOLDS drape (kıvrım evresi), 10–11 saçak, 20–21 sarkıt.
 */
export const CLOTH_FRAGMENT = `
  precision highp float;
  varying vec3 vPos, vN; varying vec2 vF;
  uniform vec3 uCam, cBase, cDeep, cSheen, cTrim, cTrimBright, cTrimDeep, cLamp;
  uniform float uOpen, uKind, uValance, uLength, uPx;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
  // Sırma şerit: bükümlü altın kordon. across, şeridin eni boyunca 0–1.
  vec3 braid(float across, float wrap) {
    float cord = sin(clamp(across, 0.0, 1.0) * 3.1416), twist = 0.5 + 0.5 * sin(vPos.x / uPx * 1.3 + across * 4.0);
    return mix(cTrimDeep, cTrimBright, 0.15 + 0.8 * twist * cord) * (0.5 + 0.6 * wrap) + cSheen * pow(cord * twist, 4.0) * 0.3;
  }
  void main() {
    vec3 n = normalize(vN), v = normalize(uCam - vPos);
    float back = step(dot(n, v), 0.0); n = mix(n, -n, back);       // kıvrımın arka yüzü: astar
    float ndv = clamp(dot(n, v), 0.0, 1.0);
    float diff = max(dot(n, normalize(vec3(-0.35, 0.5, 1.0))), 0.0);
    float wrap = diff * 0.88 + 0.12;
    // Kadife: hav, ışığı yüzeye teğet bakışta saçar; kıvrımların sırtı parlar, yüzü koyu kalır.
    float sheen = pow(1.0 - ndv, 2.2);
    float depth = mix(0.36, 1.0, smoothstep(-0.07, 0.06, vPos.z));  // kıvrım diplerindeki gölge
    float nap = noise(vec2(vF.x * 420.0, vF.y * 26.0)) * 0.45 + noise(vF * vec2(1300.0, 1100.0)) * 0.55;
    // Kıvrımın yanağı (yana bakan yüz) komşu kıvrımın gölgesinde kalır: ne ışık alır ne de hav parlaması verir.
    float facing = clamp(n.z, 0.0, 1.0), shade = mix(0.3, 1.0, smoothstep(0.02, 0.5, facing)), lit = smoothstep(0.05, 0.45, facing);
    vec3 col = mix(cDeep, cBase, wrap) * depth * shade * (0.9 + 0.2 * nap) + cSheen * sheen * (0.72 * depth + 0.1) * lit;
    // Açılan sahneden sızan sıcak ışık
    float spill = pow(max(dot(n, normalize(vec3(0.0, 0.55, -0.5) - vPos)) * 0.5 + 0.5, 0.0), 3.0) * uOpen;
    col += cLamp * spill * 0.14 * mix(0.3, 1.0, lit);
    col *= mix(1.0, 0.55, back);
    if (uKind < 0.5) {
      col *= mix(0.4, 1.0, smoothstep(uValance * 0.7, uValance * 1.9, 1.0 - vPos.y));   // farbalanın gölgesi
      float hem = uLength - vF.y;
      if (hem < 0.014) col = mix(cTrimDeep, cTrimBright, 0.5 + 0.5 * sin(vF.x * 900.0)) * (0.5 + 0.6 * wrap) * depth;   // saçak
      else if (hem < 0.019) col = cTrim * (0.55 + 0.6 * wrap) * depth + cSheen * sheen * 0.3;                        // şerit
    } else if (vF.y > 19.5) {                                           // sarkıt
      float t = vF.y - 20.0;
      col *= mix(0.48, 1.0, 0.5 + 0.5 * cos(vF.x * 6.2832)) * mix(0.5, 1.0, smoothstep(0.0, 0.4, t));   // olukların dibi ve rayın gölgesi
      if (t > 0.945) col = braid((1.0 - t) / 0.055, wrap);
    } else if (vF.y > 9.5) {                                            // saçak
      float t = vF.y - 10.0, id = floor(vF.x), across = fract(vF.x);
      if (t > 0.72 + 0.28 * hash(vec2(id, 7.0))) discard;               // teller eşit boyda değildir
      float thread = sin(across * 3.1416), twist = 0.5 + 0.5 * sin(t * 26.0 + across * 5.0 + id * 2.4);
      col = mix(cTrimDeep, cTrimBright, (0.2 + 0.8 * thread) * (0.45 + 0.55 * twist) * (0.7 + 0.3 * hash(vec2(id, 3.0))));
      col *= (0.3 + 0.7 * thread) * mix(0.4, 1.0, smoothstep(0.0, 0.4, t)) * (0.55 + 0.55 * wrap);
    } else {                                                            // drape
      float f = fract(vF.y), hem = float(${SWAG_FOLDS}) - vF.y;
      col *= mix(0.46, 1.0, smoothstep(0.0, 0.6, f)) * mix(0.5, 1.0, smoothstep(0.0, 0.8, vF.y));          // üst kıvrımın dudağı altındaki gölge, rayın gölgesi
      if (hem < 0.3) col = braid(hem / 0.3, wrap);
    }
    gl_FragColor = vec4(col, 1.0);
  }
`;

export const LIGHT_VERTEX = `
  attribute vec2 aPos; varying vec2 vUv;
  void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }
`;

/**
 * Sahne ışığı: boyanmış bir huzme yerine sahnenin kendisi hesaplanır. Arkada koyu bir fon perdesi (ya da görsel),
 * önde cilalı zemin ve bunlara düşen üç projektör; huzmeler yalnızca havadaki pus içinde, belli belirsiz görünür.
 */
export const LIGHT_FRAGMENT = `
  precision highp float;
  varying vec2 vUv;
  uniform float uAspect, uLight, uTime, uImageOn, uImageAspect;
  uniform vec2 uFocus;
  uniform sampler2D uImage;
  uniform vec3 cDeep, cBordo, cRose, cGold, cCream;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
  float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + vec2(17.0, 9.0); a *= 0.5; } return s; }
  // Pusun içinden geçen huzme: kenarı yumuşaktır, koni genişledikçe aynı ışık daha geniş alana yayılıp solar.
  float beam(vec2 p, vec2 from, vec2 to, float spread) {
    vec2 axis = normalize(to - from), v = p - from;
    float t = dot(v, axis), d = length(v - axis * t), r = 0.03 + max(t, 0.0) * spread;
    return exp(-d * d / (r * r) * 1.6) * (0.03 / r) * smoothstep(0.0, 0.12, t);
  }
  // Bir projektörün fonda bıraktığı leke: ortası dolgun, kenarı yarı gölgeyle erir.
  float spot(vec2 p, vec2 centre, vec2 radius) { float d = length((p - centre) / radius); return pow(1.0 - smoothstep(0.15, 1.0, d), 1.4); }
  // Üç projektör: ortada ana ışık, iki yanda onu genişleten dolgu ışıkları.
  float wash(vec2 p, float hw) {
    return spot(p, vec2(0.0, 0.55), vec2(hw * 0.66, 0.43))
      + 0.5 * spot(p, vec2(-hw * 0.56, 0.5), vec2(hw * 0.52, 0.37))
      + 0.5 * spot(p, vec2(hw * 0.56, 0.5), vec2(hw * 0.52, 0.37));
  }
  // Fon görseli: arka duvarı kırpmadan doldurur (object-fit: cover), uFocus görselde korunacak noktadır.
  vec3 picture(vec2 uv, float wallAspect, float blur) {
    vec2 scale = wallAspect > uImageAspect ? vec2(1.0, uImageAspect / wallAspect) : vec2(wallAspect / uImageAspect, 1.0);
    return texture2D(uImage, uFocus * (1.0 - scale) + uv * scale, blur).rgb;
  }
  void main() {
    vec2 p = vec2((vUv.x - 0.5) * uAspect, vUv.y);
    float L = uLight * uLight;                              // akkor lamba: parlaklık, ayarın gerisinden gelir
    vec3 lamp = mix(cGold, cCream, 0.2 + 0.5 * uLight);     // kısıkken kehribar, açıldıkça beyaza döner
    vec3 cloth = mix(cBordo, cRose, 0.5);                   // fon kumaşının kendi rengi; görünen renk = kumaş × ışık
    float hw = min(uAspect * 0.5, 0.95), floorY = 0.125;
    vec3 col;
    float wall = uAspect / (1.0 - floorY);
    if (p.y > floorY && uImageOn > 0.5) {
      // Boyalı fon (görsel): ışıklar kapalıyken karanlıkta kalır, projektörler yandıkça ortaya çıkar.
      // Üstüne yazı geldiği için kumaş rengine doğru kısılır ve aşağıya doğru koyulaşır.
      vec3 img = mix(cBordo, picture(vec2(vUv.x, (p.y - floorY) / (1.0 - floorY)), wall, 0.0), 0.62);
      float lit = wash(p, hw);
      col = img * lamp * (0.03 + (0.22 + 0.52 * lit) * L);
      col = mix(cDeep * 0.5, col, mix(0.3, 1.0, smoothstep(floorY, 0.75, p.y)));
      col *= mix(0.5, 1.0, smoothstep(floorY, floorY + 0.06, p.y));
    } else if (p.y > floorY) {
      // Fon perdesi: ışık yukarıdan ve önden geldiği için kıvrımların sırtı aydınlanır, araları gölgede kalır.
      float ridge = 0.5 + 0.5 * sin(p.x * 37.0 / sqrt(hw) + 1.7 * sin(p.x * 5.0 + p.y * 0.9) + 0.6 * sin(p.y * 3.1));
      float fold = mix(0.5, 1.0, ridge * ridge * (3.0 - 2.0 * ridge));
      float nap = 0.94 + 0.12 * noise(vec2(p.x * 260.0, p.y * 28.0));
      float lit = wash(p, hw);
      col = cDeep * mix(0.26, 0.4, p.y) * mix(0.8, 1.0, ridge);
      col += cloth * lamp * lit * fold * nap * 1.1 * L;                  // üstteki yazı okunaklı kalsın diye ölçülü
      col += lamp * pow(ridge, 6.0) * lit * 0.035 * L;                  // kıvrım sırtlarında kadife parıltısı
      col *= mix(0.5, 1.0, smoothstep(floorY, floorY + 0.06, p.y));     // fonun zemine değdiği yerdeki gölge
    } else {
      float depth = (floorY - p.y) / floorY;                // 0: arka kenar, 1: sahnenin önü
      float fx = p.x / (hw * (0.62 + 0.5 * depth));
      float lit = exp(-fx * fx * 1.5) * exp(-pow((depth - 0.34) / 0.6, 2.0));
      float boards = noise(vec2(p.x * 26.0 / (1.0 + depth * 0.45), 3.0));          // sahne tahtaları
      vec2 up = vec2(p.x, floorY + (floorY - p.y) * 2.6);                           // cilalı zeminde fonun yansıması
      vec3 mirror = cloth * wash(up, hw);
      if (uImageOn > 0.5) mirror = mix(cBordo, picture(vec2(vUv.x, (up.y - floorY) / (1.0 - floorY)), wall, 3.0), 0.62) * (0.3 + 0.5 * wash(up, hw));
      col = cDeep * (0.28 + 0.08 * boards);
      col += (cBordo * lit * 0.75 + mirror * (0.34 - 0.18 * depth)) * lamp * (0.78 + 0.22 * boards) * L;
    }
    // Projektörler görünmez; yalnızca havadaki pus içinden geçen ışık seçilir. Lambaya yakınken belirgin, aşağı indikçe erir.
    float haze = 0.35 + 0.65 * fbm(vec2(p.x * 2.2, p.y * 1.5) + vec2(uTime * 0.018, -uTime * 0.03));
    float cone = max(hw, 0.5);                                                       // dar ekranda huzme incelip parlamasın
    float beams = beam(p, vec2(0.0, 1.17), vec2(0.0, 0.55), cone * 0.72)
      + 0.6 * beam(p, vec2(-hw * 0.34, 1.16), vec2(-hw * 0.56, 0.5), cone * 0.6)
      + 0.6 * beam(p, vec2(hw * 0.34, 1.16), vec2(hw * 0.56, 0.5), cone * 0.6);
    col += lamp * beams * haze * 0.5 * L;
    col *= 1.0 - 0.42 * pow(abs(p.x) / (uAspect * 0.5), 2.5);                        // kenarlara doğru kararma
    col += (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) * (2.0 / 255.0);     // koyu geçişlerde bantlanmayı kırar
    gl_FragColor = vec4(col, 1.0);
  }
`;
