/*
 * Karşılama sahnesinin GLSL gölgelendiricileri. Çizimi stage-curtain.ts yönetir.
 * Dünya birimleri: sahnenin yüksekliği 1, genişliği "aspect"; y yukarı, z izleyiciye doğrudur.
 */

/** Farbaladaki (üst perde) kıvrım sayısı; geometri ve gölgelendirme aynı sayıyı kullanır. */
export const SWAG_FOLDS = 5;

/** Perde ve farbala: konum(3) + normal(3) + kumaş koordinatı(2). */
export const CLOTH_VERTEX = `
  attribute vec3 aPos; attribute vec3 aN; attribute vec2 aF;
  uniform float uAspect, uDist, uKind, uValance, uLength, uTime, uSway, uBreeze;
  varying vec3 vPos, vN; varying vec2 vF;
  void main() {
    vec3 pos = aPos, n = aN;
    if (uKind > 0.5) {                                // farbala: perde açılırken kalkan havayla etekleri ve saçağı hafifçe salınır
      float hang = clamp((1.0 - aPos.y) / uValance, 0.0, 1.4); hang *= hang;
      float phase = uTime * 2.2 + aPos.x * 2.4;                // sürekli salınım (uBreeze) farbalaya uygulanmaz
      pos.x += uSway * hang * sin(phase); pos.z += uSway * hang * 1.6 * cos(phase * 0.83 + 1.0);
    } else if (uBreeze > 0.0) {
      // Yan perdeler: salondaki hafif hava akımıyla sürekli, yavaş bir salınım. Fizik benzetiminin üstüne eklenir;
      // ray sabittir, genlik etekte en büyüktür (uBreeze, sahne yüksekliği cinsinden). İki farklı periyot üst üste
      // bindiği için hareket kendini tekrar ediyormuş gibi görünmez. Kıvrımların ışığı da salınımla birlikte kayar.
      float hang = clamp((1.0 - aPos.y) / uLength, 0.0, 1.0); hang *= hang;
      float a = uTime * 0.9 + aPos.y * 2.6 + aPos.x * 1.3, b = uTime * 0.53 + aPos.x * 3.1 - aPos.y * 1.2;
      float amp = uBreeze * hang;
      pos.z += amp * (0.65 * sin(a) + 0.35 * sin(b));
      pos.x += amp * 0.4 * cos(uTime * 0.7 + aPos.y * 1.9);
      // aN birim uzunlukta değil (komşu farklarından gelen çapraz çarpım); eğim, birim normal üzerine eklenir.
      n = normalize(aN); n.x -= amp * (0.65 * 1.3 * cos(a) + 0.35 * 3.1 * cos(b)) * 2.0 * sign(n.z);
    }
    vPos = pos; vN = n; vF = aF;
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
  uniform vec4 uSpot;                                       // ürün spotu: x merkez, y taban, w yarı genişlik (0: kapalı)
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
  // Tavandaki bir spotun pusta seçilen konisi: a'dan (lamba) b'ye (ışığın düştüğü yer) iner, w0'dan w1'e genişler.
  // Kenarı pusta dağılıp yumuşakça erir, lambaya yakın yerde en parlaktır. t ile birlikte döner (0: lamba, 1: varış).
  float shaft(vec2 p, vec2 a, vec2 b, float w0, float w1, out float t) {
    t = clamp((a.y - p.y) / (a.y - b.y), 0.0, 1.0);
    float d = abs(p.x - mix(a.x, b.x, t)) / mix(w0, w1, t);
    return exp(-d * d * 2.2) * smoothstep(b.y - 0.02, b.y + 0.08, p.y);
  }
  // Bir projektörün fonda bıraktığı leke: ortası dolgun, kenarı yarı gölgeyle erir.
  float spot(vec2 p, vec2 centre, vec2 radius) { float d = length((p - centre) / radius); return pow(1.0 - smoothstep(0.15, 1.0, d), 1.4); }
  // Üç projektör: ortada ana ışık, iki yanda onu genişleten dolgu ışıkları; alçakta sahnenin ortasındaki kutuyu
  // arkadan saran geniş bir hale. Fon böylece zemine kadar aydınlık kalır.
  float wash(vec2 p, float hw) {
    return spot(p, vec2(0.0, 0.55), vec2(hw * 0.66, 0.43))
      + 0.5 * spot(p, vec2(-hw * 0.56, 0.5), vec2(hw * 0.52, 0.37))
      + 0.5 * spot(p, vec2(hw * 0.56, 0.5), vec2(hw * 0.52, 0.37))
      + 0.7 * spot(p, vec2(0.0, 0.3), vec2(hw * 0.8, 0.36));
  }
  // Tepedeki bir spotun fonda bıraktığı iz (scallop): üstte kemer biçiminde belirgin bir kenarla başlar, hemen
  // altında en parlaktır, aşağı indikçe genişleyip söner.
  float scallop(vec2 p, float x0, float top) {
    float d = top - p.y, w = 0.05 + 0.42 * sqrt(max(d, 0.0));
    return smoothstep(-0.01, 0.05, d) * (1.0 - smoothstep(w * 0.5, w, abs(p.x - x0))) * exp(-max(d, 0.0) * 1.8);
  }
  // Fonun aydınlanışı: geniş ve yumuşak bir dolgu, üstüne üç spot izi. Işık yukarıdan geldiği için fonun dibi
  // doğal olarak kararır; zemine değdiği yer böylece yumuşak bir geçişle biter.
  float wallLevel(vec2 p, float hw, float floorY) {
    float glow = 1.0 - 0.45 * smoothstep(0.25, 1.05, length(vec2(p.x / (hw * 1.15), (p.y - 0.62) * 1.3)));
    // Ortadaki spot fona kemerli izini bırakır; yan spotlar zemine yöneldiği için fonda yalnızca konilerinin
    // arkasında yumuşak, kenarsız bir aydınlık kalır.
    float spots = scallop(p, 0.0, 0.88) + 0.32 * spot(p, vec2(-hw * 0.56, 0.5), vec2(hw * 0.2, 0.42))
      + 0.32 * spot(p, vec2(hw * 0.56, 0.5), vec2(hw * 0.2, 0.42));
    float fall = mix(0.5, 1.0, smoothstep(floorY, floorY + 0.32, p.y));
    return (0.3 * glow + 0.62 * spots) * fall * mix(0.62, 1.0, smoothstep(1.0, 0.86, p.y));
  }
  // Mermer damarı: gürültüyle bükülmüş eş-aralıklı çizgiler; üs büyüdükçe damar incelir. Uzakta (far) damar
  // inceltilmez, yalnızca solar; böylece perspektifte titremez.
  float vein(vec2 g, vec2 dir, float warp, float sharp) {
    float t = dot(g, dir) + warp * fbm(g * 0.55 + dir * 7.0);
    return pow(1.0 - abs(sin(t)), sharp);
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
    vec3 velvet = mix(cBordo, cRose, 0.8);                  // fon kumaşının kendi rengi; görünen renk = kumaş × ışık
    vec3 tint = mix(vec3(1.0), lamp, 0.12);                 // fonda kehribar az: kumaşın erik rengi korunur
    float hw = min(uAspect * 0.5, 0.95), floorY = 0.3;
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
      float fold = mix(0.92, 1.0, ridge * ridge * (3.0 - 2.0 * ridge));   // gergin kadife fon: kıvrımlar zor seçilir
      float nap = 0.96 + 0.08 * noise(vec2(p.x * 260.0, p.y * 28.0));
      // Erik tonunda gergin kadife fon; tepedeki üç projektör üzerine aşağı doğru genişleyip solan kamalar düşürür.
      col = cDeep * 0.22;
      col += velvet * tint * wallLevel(p, hw, floorY) * fold * nap * L;
      col *= mix(0.72, 1.0, smoothstep(floorY, floorY + 0.035, p.y));   // fonun zemine değdiği yerdeki yumuşak gölge
    } else {
      // Cilalı koyu mermer. Böyle bir yüzeyde asıl görünen yansımadır: fon, uzakta (sıyırarak bakılan yerde) neredeyse
      // ayna gibi, yakında zayıf ve bulanık yansır. Arka kenarda zemin fonun yansımasıyla başladığı için birleşim
      // kesintisizdir; yalnızca ince bir temas gölgesi kalır.
      float depth = (floorY - p.y) / floorY;                // 0: arka kenar, 1: sahnenin önü
      float z = 1.0 / (0.22 + 1.5 * depth);                 // perspektif: arka kenar uzakta, ön kenar yakında
      vec2 ground = vec2(p.x * z, z) * 1.5;
      float far = smoothstep(1.0, 4.5, z);
      vec3 stone = mix(cDeep * 0.55, mix(cDeep, cBordo, 0.55), fbm(ground * 0.7 + 11.0));
      float veins = 0.6 * vein(ground, vec2(0.83, 0.55), 4.5, 26.0) + 0.35 * vein(ground * 1.7, vec2(-0.6, 0.8), 3.5, 34.0);
      stone += mix(cRose, cGold, 0.35) * veins * 0.34 * mix(1.0, 0.3, far);
      float fx = p.x / (hw * (0.62 + 0.5 * depth));
      // Spot, ürünün durduğu yere (zeminin ortası, önden üçte iki) düşer; sahnenin geri kalanı daha karanlıktır.
      float lit = exp(-fx * fx * 1.3) * exp(-pow((depth - 0.62) / 0.32, 2.0));
      if (uSpot.w > 0.0) {
        // Ürünün spotu zeminde kenarı belirgin, perspektifle basık bir elips bırakır; geri kalan zemin loşta kalır.
        // Üç spot da ürüne baktığı için havuz tek ve geniştir; kenarı yumuşakça erir.
        vec2 e = vec2((p.x - uSpot.x) / (uSpot.w * 1.7), (p.y - uSpot.y) / (uSpot.w * 0.36));
        lit = 0.35 * lit + 1.3 * (1.0 - smoothstep(0.35, 1.0, length(e)));
      }
      col = stone * mix(vec3(1.0), lamp, 0.3) * (0.08 + L * (0.42 + 0.9 * lit));
      // Yansıma: ayna noktası fonda, zeminden aynı yükseklikte; pürüzlü cila onu derinlikle yanlara bulandırır.
      float rough = (noise(vec2(p.x * 55.0, depth * 9.0)) - 0.5) * 0.06 * depth;
      vec2 up = vec2(p.x + rough, floorY + (floorY - p.y) * 1.4);
      vec3 mirror = cDeep * 0.22 + velvet * tint * wallLevel(up, hw, floorY) * L;
      if (uImageOn > 0.5) mirror = mix(cBordo, picture(vec2(vUv.x, (up.y - floorY) / (1.0 - floorY)), wall, 3.0), 0.62) * (0.3 + 0.5 * wash(up, hw)) * L;
      // Sıyırarak bakılan arka kenarda cila neredeyse aynadır: zemin orada fonun yansımasıyla aynı renkte başlar,
      // birleşim çizgisi kaybolur. Öne geldikçe taşın kendisi görünür.
      float fresnel = mix(0.92, 0.18, smoothstep(0.0, 0.85, depth));
      col = mix(col, mirror, fresnel);
      col *= mix(0.72, 1.0, smoothstep(0.0, 0.12, depth));                         // temas gölgesi (fondakiyle simetrik)
      col *= mix(1.0, 0.5, smoothstep(0.8, 1.0, depth));                           // sahnenin ön kenarı ışık almaz
    }
    // Projektörler görünmez; yalnızca havadaki pus içinden geçen ışık seçilir. Lambaya yakınken belirgin, aşağı indikçe erir.
    float haze = 0.35 + 0.65 * fbm(vec2(p.x * 2.2, p.y * 1.5) + vec2(uTime * 0.018, -uTime * 0.03));
    float cone = max(hw, 0.5);                                                       // dar ekranda huzme incelip parlamasın
    float beams = beam(p, vec2(0.0, 1.17), vec2(0.0, 0.55), cone * 0.72);
    col += mix(lamp, cRose * 1.6, 0.45) * beams * haze * 0.62 * L;           // pus, fonun gül rengini alır
    if (uSpot.w > 0.0) {
      // Ürünün tepesindeki spot: tavandan inen, ürüne doğru genişleyen ve pusun içinde seçilen bir koni.
      float t;
      float key = shaft(p, vec2(uSpot.x, 1.15), uSpot.xy, uSpot.w * 0.3, uSpot.w * 1.2, t);
      col += lamp * key * (0.09 + 0.14 * (1.0 - t)) * (0.45 + 0.9 * haze) * L;
      // Yan spotlar da ürüne çevrilidir: tavanın iki yanından ürüne doğru eğik inen, daha sönük geniş koniler.
      for (int k = -1; k <= 1; k += 2) {
        float s = float(k);
        float side = shaft(p, vec2(s * hw * 0.55, 1.15), vec2(uSpot.x + s * uSpot.w * 0.35, uSpot.y), hw * 0.07, uSpot.w * 1.0, t);
        col += lamp * side * (0.08 + 0.13 * (1.0 - t)) * (0.45 + 0.9 * haze) * L;
      }
    }
    col *= 1.0 - 0.42 * pow(abs(p.x) / (uAspect * 0.5), 2.5);                        // kenarlara doğru kararma
    col += (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) * (2.0 / 255.0);     // koyu geçişlerde bantlanmayı kırar
    gl_FragColor = vec4(col, 1.0);
  }
`;
