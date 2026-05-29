import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Middleware
app.use(express.json({ limit: "15mb" }));

// Lazy initializer for Gemini Client
let aiClient: GoogleGenAI | null = null;
function getGenAI(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is required. Please set it in your environment settings.");
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// Fallback translations dictionary
const fallbackTranslations: Record<string, any> = {
  "English": {
    awakening: {
      title: "The Awakening",
      angle: "Wide Cinematic Establishing Shot, Soft Natural Backlighting",
      action: "The screenplay begins with an atmospheric setting. We introduce the core environment backdrop of the tale. The camera slowly tracks across the scene, highlighting the tranquil layout before the story escalates.",
      dialogue: "Is anyone there?",
      narration: "A sudden quiet falls over the scene, framing a new journey of discovery."
    },
    departure: {
      title: "The Spark of Departure",
      angle: "Tracking Medium Close-up, Focus on Key Subject",
      action: "A catalyst event takes place. The central themes become visible as the lights grow warmer. Shadows lengthen across the frame, building a rich composition that mirrors the rising curiosity.",
      dialogue: "This is far more complex than we imagined.",
      narration: "The first step is always taken in the blind faith of what lies ahead."
    },
    uncertainty: {
      title: "The Edge of Uncertainty",
      angle: "Dramatic Low-Angle Profile, Deep Chiaroscuro Contrast",
      action: "Tension begins to manifest as our characters navigate the primary conflict. The color palette shifts to deeper cool tones, symbolizing the mounting stakes of their endeavor.",
      dialogue: "There's no turning back from here.",
      narration: "To understand the truth, one must brave the longest shadows."
    },
    breakthrough: {
      title: "The Climactic Breakthrough",
      angle: "Dynamic Dutch Angle, High Contrast Warm Key Lights",
      action: "The core conflict scales to its absolute peak. In a burst of vibrant color, the emotional core of the premise is realized. A powerful physical or atmospheric revelation defines this pivotal moment.",
      dialogue: "Now! Keep your eyes on the horizon!",
      narration: "When the darkness is absolute, the inner light breaks through."
    },
    reflection: {
      title: "A Quiet Reflection",
      angle: "High Angle Extreme Wide Shot, Over-the-Shoulder Perspective",
      action: "The dust settles as a warm, serene glow covers the setting. A profound silence is broken by a sense of hope. The architecture of the environment displays the visual remnants of the climax.",
      dialogue: "We actually made it through.",
      narration: "The storm has passed, leaving a silent slate of endless possibilities."
    },
    horizon: {
      title: "The Final Horizon",
      angle: "Slow Outward Zoom, Soft Vignette and Cinematic Fog",
      action: "The characters contemplate the vast future from a high viewpoint. The horizon stretches into a beautiful, misty sunrise. The frame slowly fades to black, leaving a lingering, powerful emotion.",
      dialogue: "",
      narration: "And so, the quiet blueprint of a new era is etched forever under the sky."
    }
  },
  "Bahasa Indonesia": {
    awakening: {
      title: "Kebangkitan Pertama",
      angle: "Wide Cinematic Establishing Shot, Backlight Alami Lembut",
      action: "Naskah dimulai dengan latar atmosfer yang tenang. Kami memperkenalkan latar belakang lingkungan utama dari kisah ini. Kamera bergerak lambat melintasi pemandangan, menyoroti ketenangan suasana sebelum cerita bereskalasi.",
      dialogue: "Apakah ada orang di sana?",
      narration: "Keheningan tiba-tiba melanda adegan, membingkai perjalanan penemuan yang baru."
    },
    departure: {
      title: "Percikan Keberangkatan",
      angle: "Tracking Medium Close-up, Fokus pada Subjek Utama",
      action: "Sebuah peristiwa pemicu terjadi. Tema sentral mulai terlihat saat pencahayaan menjadi lebih hangat. Bayangan memanjang di sepanjang bingkai, membangun komposisi kaya yang mencerminkan rasa ingin tahu yang meningkat.",
      dialogue: "Ini jauh lebih rumit daripada yang kita bayangkan.",
      narration: "Langkah pertama selalu diambil dengan keyakinan penuh terhadap apa yang ada di depan."
    },
    uncertainty: {
      title: "Ujung Ketidakpastian",
      angle: "Dramatic Low-Angle Profile, Kontras Chiaroscuro yang Dalam",
      action: "Ketegangan mulai muncul saat karakter kita menavigasi konflik utama. Palet warna bergeser ke nada dingin yang lebih gelap, melambangkan taruhan yang semakin meningkat dari upaya mereka.",
      dialogue: "Tidak ada jalan kembali dari sini.",
      narration: "Untuk memahami kebenaran, seseorang harus berani menghadapi bayang-bayang terpanjang."
    },
    breakthrough: {
      title: "Klimaks Terobosan",
      angle: "Dynamic Dutch Angle, Cahaya Kunci Hangat Kontras Tinggi",
      action: "Konflik inti meningkat ke puncaknya yang mutlak. Dalam ledakan warna yang hidup, inti emosional dari premis terwujud. Wahyu fisik atau atmosferik yang kuat mendefinisikan momen penting ini.",
      dialogue: "Sekarang! Tetap tatap cakrawala!",
      narration: "Ketika kegelapan mutlak, cahaya batin menembus keluar."
    },
    reflection: {
      title: "Renungan Sunyi",
      angle: "High Angle Extreme Wide Shot, Perspektif Over-the-Shoulder",
      action: "Debu mereda saat cahaya hangat dan tenang menyelimuti latar. Keheningan yang mendalam dipecahkan oleh rasa harapan. Arsitektur lingkungan menampilkan sisa-sisa visual dari klimaks.",
      dialogue: "Kita benar-benar berhasil melewatinya.",
      narration: "Badai telah berlalu, meninggalkan lembaran sunyi dengan kemungkinan tak terbatas."
    },
    horizon: {
      title: "Cakrawala Akhir",
      angle: "Slow Outward Zoom, Vignette Lembut dan Kabut Sinematik",
      action: "Karakter merenungkan masa depan yang luas dari tempat tinggi. Cakrawala membentang menjadi matahari terbit yang indah dan berkabut. Bingkai perlahan memudar menjadi hitam, meninggalkan emosi mendalam yang membekas.",
      dialogue: "",
      narration: "Dan begitulah, cetak biru sunyi dari era baru terukir selamanya di bawah langit."
    }
  },
  "Español": {
    awakening: {
      title: "El Despertar",
      angle: "Toma de Establecimiento Cinemática Amplia, Retroiluminación Natural Suave",
      action: "El guión comienza con un escenario atmosférico. Introducimos el entorno principal de la historia. La cámara avanza lentamente a través de la escena, destacando el diseño tranquilo antes de que la historia aumente de intensidad.",
      dialogue: "¿Hay alguien ahí?",
      narration: "Un silencio repentino cae sobre la escena, enmarcando un nuevo viaje de descubrimiento."
    },
    departure: {
      title: "La Chispa de la Partida",
      angle: "Plano Medio Corto con Seguimiento, Enfoque en el Sujeto Clave",
      action: "Ocurre un evento catalizador. Los temas centrales se vuelven visibles a medida que las luces se vuelven más cálidas. Las sombras se alargan en el encuadre, creando una rica composición que refleja la creciente curiosidad.",
      dialogue: "Esto es mucho más complejo de lo que imaginábamos.",
      narration: "El primer paso siempre se da con la fe ciega de lo que se encuentra por delante."
    },
    uncertainty: {
      title: "El Borde de la Incertidumbre",
      angle: "Perfil Dramático de Ángulo Bajo, Contraste Chiaroscuro Profundo",
      action: "La tensión comienza a manifestarse a medida que nuestros personajes navegan por el conflicto principal. La paleta de colores cambia a tonos fríos más profundos, simbolizando lo que está en juego.",
      dialogue: "No hay vuelta atrás desde aquí.",
      narration: "Para comprender la verdad, uno debe desafiar las sombras más largas."
    },
    breakthrough: {
      title: "El Avance del Clímax",
      angle: "Ángulo Holandés Dinámico, Luces de Clave Cálidas de Alto Contraste",
      action: "El conflicto central alcanza su punto más alto. En un estallido de color vibrante, se revela el núcleo de la premisa. Una poderosa revelación física o ambiental define este momento crucial.",
      dialogue: "¡Ahora! ¡Mantengan los ojos en el horizonte!",
      narration: "Cuando la oscuridad es absoluta, la luz interior se abre paso."
    },
    reflection: {
      title: "Una Reflexión Silenciosa",
      angle: "Plano General Extremo de Ángulo Alto, Perspectiva Sobre el Hombro",
      action: "El polvo se asienta mientras un resplandor cálido y sereno cubre el escenario. Un profundo silencio se rompe con una sensación de esperanza. El entorno muestra los restos visuales del clímax.",
      dialogue: "Realmente lo logramos.",
      narration: "La tormenta ha pasado, dejando una pizarra silenciosa de infinitas posibilidades."
    },
    horizon: {
      title: "El Horizonte Final",
      angle: "Zoom Lento Hacia Afuera, Viñeta Suave y Niebla Cinemática",
      action: "Los personajes contemplan el vasto futuro desde un mirador elevado. El horizonte se extiende en un hermoso ocaso o amanecer brumoso. El encuadre se desvanece lentamente a negro.",
      dialogue: "",
      narration: "Y así, el silencioso diseño de una nueva era queda grabado para siempre bajo el cielo."
    }
  },
  "Français": {
    awakening: {
      title: "L'Éveil",
      angle: "Plan d'Ensemble Cinématographique Extrême, Contre-jour Naturel Doux",
      action: "Le scénario s'ouvre sur un cadre atmosphérique. Nous introduisons le décor de fond de l'histoire. La caméra se déplace lentement sur la scène pour révéler son calme olympien.",
      dialogue: "Y a-t-il quelqu'un ?",
      narration: "Un silence soudain tombe sur la scène, initiant une nouvelle quête de découverte."
    },
    departure: {
      title: "L'Étincelle du Départ",
      angle: "Plan Moyen Suivi, Mise au Point sur le Sujet",
      action: "Un événement déclencheur survient. Les thèmes centraux apparaissent alors que la lumière se réchauffe. Les ombres s'allongent, créant une riche structure visuelle.",
      dialogue: "C'est bien plus complexe que prévu.",
      narration: "Le premier pas est toujours guidé par une confiance aveugle en l'avenir."
    },
    uncertainty: {
      title: "Le Seuil de l'Incertitude",
      angle: "Profil Dramatique en Contre-plongée, Ombre et Lumière Lourdes",
      action: "La tension s'installe tandis que nos héros naviguent dans le conflit. Les tons bleus froids dominent l'écran, reflétant le danger grandissant.",
      dialogue: "Plus de retour en arrière possible.",
      narration: "Pour révéler la vérité, il faut savoir affronter de grandes ombres."
    },
    breakthrough: {
      title: "Révélation Culminante",
      angle: "Cadrage Oblique (Dutch Angle) Dynamique, Lumière Chaude Forte",
      action: "L'intrigue atteint son paroxysme. Une explosion de couleurs éclaire l'écran alors que la vérité éclate. Cet instant fige une transformation magistrale.",
      dialogue: "Maintenant ! Regardez tous vers l'horizon !",
      narration: "C'est au cœur des ténèbres que jaillit l'éclat de notre force."
    },
    reflection: {
      title: "Dans le Calme du Soir",
      angle: "Plan en Plongée Extrême, Vue Par-dessus l'Épaule",
      action: "La poussière retombe sous une lueur paisible. Le silence est à nouveau porteur d'espoir, montrant les éclats artistiques du dénouement.",
      dialogue: "Nous y sommes parvenus.",
      narration: "La tempête s'est tue, ouvrant un chapitre d'une infinie pureté."
    },
    horizon: {
      title: "L'Horizon Équitable",
      angle: "Zoom Arrière Lent, Flou Artistique et Brume Cinématographique",
      action: "Les visages se tournent vers l'avenir depuis les cimes. Un panorama majestueux s'étend à perte de vue. L'écran s'éteint pour laisser place à la réflexion.",
      dialogue: "",
      narration: "C'est ainsi qu'un nouveau monde s'écrit sous la voûte céleste."
    }
  },
  "Deutsch": {
    awakening: {
      title: "Das Erwachen",
      angle: "Weite filmische Totale, Sanftes natürliches Gegenlicht",
      action: "Das Drehbuch beginnt in einer stimmungsvollen Atmosphäre. Wir führen die grundlegende Umgebung der Geschichte ein. Die Kamera gleitet langsam über die Szene und betont die friedliche Struktur.",
      dialogue: "Ist da jemand?",
      narration: "Eine plötzliche Stille legt sich über die Szene und rahmt eine neue Entdeckungsreise ein."
    },
    departure: {
      title: "Der Funke des Aufbruchs",
      angle: "Verfolgende Halbnahaufnahme, Fokus auf das Hauptsubjekt",
      action: "Ein auslösendes Ereignis findet statt. Die zentralen Themen werden sichtbar, während das Licht wärmer wird. Lange Schatten strecken sich durch das Bild und erzeugen eine vielschichtige Bildkomposition.",
      dialogue: "Das ist weitaus komplexer, als wir dachten.",
      narration: "Der erste Schritt wird immer im blinden Glauben an das Kommende getan."
    },
    uncertainty: {
      title: "Am Abgrund der Ungewissheit",
      angle: "Dramatisches Profil aus der Froschperspektive, Tiefer Chiaroscuro-Kontrast",
      action: "Spannung macht sich breit, während sich unsere Figuren durch den Hauptkonflikt bewegen. Die Farbpalette wechselt zu kälteren Tönen, was die steigenden Risiken symbolisiert.",
      dialogue: "Von hier gibt es kein Zurück mehr.",
      narration: "Um die Wahrheit zu begreifen, muss man den längsten Schatten trotzen."
    },
    breakthrough: {
      title: "Der klimatische Durchbruch",
      angle: "Dynamische Schrägstellung, Kontrastreiches warmes Führungslicht",
      action: "Der eigentliche Konflikt spitzt sich dramatisch zu. In einer Explosion lebendiger Farben offenbart sich der emotionale Kern der Geschichte. Eine bahnbrechende Entdeckung definiert diesen Moment.",
      dialogue: "Jetzt! Haltet den Blick auf den Horizont gerichtet!",
      narration: "Wenn die Dunkelheit absolut ist, bricht das innere Licht hervor."
    },
    reflection: {
      title: "Eine stille Reflexion",
      angle: "Vogelperspektive Weitwinkel, Blick über die Schulter",
      action: "Der Staub legt sich langsam, während ein warmes, friedliches Leuchten die Szene umgibt. Eine tiefe Stille wird durch ein Gefühl der Hoffnung gebrochen.",
      dialogue: "Wir haben es tatsächlich geschafft.",
      narration: "Der Sturm hat sich gelegt und hinterlässt eine leere Leinwand unendlicher Möglichkeiten."
    },
    horizon: {
      title: "Der finale Horizont",
      angle: "Langsamer Zoom zurück, Sanfte Vignette und filmischer Nebel",
      action: "Die Protagonisten blicken von einer Anhöhe in die weite Ferne. Der Horizont erstreckt sich in einem wunderschönen Sonnenaufgang. Die Blende schließt sich langsam zu Schwarz.",
      dialogue: "",
      narration: "Und so wird das stille Fundament einer neuen Ära für immer unter dem Himmel verewigt."
    }
  },
  "日本語": {
    awakening: {
      title: "目覚め",
      angle: "ワイドシネマティックスエスタブリッシング・ショット、柔らかな自然の逆光",
      action: "物語は情緒ある空気感の中で幕を開けます。主人公たちを取り巻く世界観が提示され、カメラは静寂に包まれた風景をゆっくりとトラッキングしていきます。",
      dialogue: "誰かそこにいるの？",
      narration: "突然の静けさが、新たなる冒険の始まりを静かに告げた。"
    },
    departure: {
      title: "出発の兆し",
      angle: "トラッキングミディアムクローズアップ、主要な被写体にフォーカス",
      action: "旅立ちを促す出来事が発生。暖かな光の差し込みと共に、メインテーマが浮かび上がります。ドラマチックに伸びる影が知的好奇心の高まりを視覚化します。",
      dialogue: "想像していたよりも遥かに複雑のようだ。",
      narration: "第一歩は、常にこの先に待ち受ける運命への揺るぎない信頼から。"
    },
    uncertainty: {
      title: "不確実性の端",
      angle: "ドラマチックなローアングル、深みのある明暗対比",
      action: "葛藤の訪れ。キャラクターたちが重大な決断を迫られるシーン。全体的なトーンが寒色系へと移行し、緊迫した空気を醸し出します。",
      dialogue: "もう、引き返すことはできない。",
      narration: "本当に大切な真実を知るため、人は長い影が潜む闇へ挑む。"
    },
    breakthrough: {
      title: "クライマックスの突破点",
      angle: "ダイナミックなダッチアングル、コントラストの効いた暖かいキーライト",
      action: "最大の対立点へと上り詰めます。鮮明な色彩と激情のうねりの中で、キャラクターの感情は頂点に達し、すべてを照らし出す強烈な閃光が走ります。",
      dialogue: "今だ！ 地平線を見据えて走り抜け！",
      narration: "闇が深まれば深まるほど、内なる輝きが突破口を開く。"
    },
    reflection: {
      title: "静かなる内省",
      angle: "ハイアングルエクストリームワイドショット、肩越しの視点",
      action: "すべての騒乱が収まり、穏やかな夕光が辺り一面を満たしていきます。残された残響の中に確かな変化と、確信に満çた静かな希望が宿ります。",
      dialogue: "ついに、乗り越えられたんだね。",
      narration: "嵐は去った。目の前には、白紙のキャンバスのように無限の可能性が広がっている。"
    },
    horizon: {
      title: "最終地平線",
      angle: "緩やかなアウトズーム、ソフトなビネット加工と霧のエフェクト",
      action: "高い丘から広大な未来の展望をじっと見つめます。地平線は美しく朝霧の中に霞み、ストーリーは情感に満たしたフェードアウトを迎えます。",
      dialogue: "",
      narration: "そして、新しい時代の静かな幕開けが、永遠なる大空の下に刻まれた。"
    }
  },
  "简体中文": {
    awakening: {
      title: "觉醒时刻",
      angle: "戏剧化宽荧幕全景镜头，柔和温暖的自然背光",
      action: "剧本在具有强烈氛围感的场景中展开。我们引入了故事的核心世界背景。镜头动作平缓舒展，捕捉静谧的环境变化，为叙事升级做铺垫。",
      dialogue: "有人在那里吗？",
      narration: "周遭突然陷入了一片寂静，为这段探寻之旅拉开了序幕。"
    },
    departure: {
      title: "动身之火花",
      angle: "跟拍中景近写，焦点精确汇聚于主要人物",
      action: "由于核心事件被触发，主角踏上征程。核心主题伴随着明亮暖黄的光线悄然显现，丰富的光影构成映射出不断攀升的未知与好奇心。",
      dialogue: "这比我们最初设想的要复杂得多。",
      narration: "第一步，总是伴随着对未知的坚定信念迈出。"
    },
    uncertainty: {
      title: "不确定之边缘",
      angle: "戏剧化的低仰角侧面特写，强烈的明暗反差调性",
      action: "随着危机浮现，局势开始变得急促多变。对比度转向深冷色调，强化内心冲突及命运角逐的严肃性。",
      dialogue: "我们已经无路可退了。",
      narration: "为了寻找终极答案，我们必须勇闯最深沉的幽暗。"
    },
    breakthrough: {
      title: "高潮之破晓",
      angle: "具有冲击性的斜角构图，高饱和高反差暖源光",
      action: "矛盾升级至最终阶段。在炫目璀璨的色彩冲击中，真挚强大的情感内核彻底爆发，一幅充满力量的物理或精神画卷在此时定格。",
      dialogue: "就是现在！紧盯着前方的曙光！",
      narration: "当黑暗重重，内心的那道光芒便在废墟之上破土而出。"
    },
    reflection: {
      title: "无声的低回",
      angle: "极高空俯瞰全景，采用过肩叙事视角",
      action: "风暴渐息，温和煦烂的余晖映照着整片荒原。漫长的寂静中孕育着勃勃生机，残余的历史废墟诉说着刚刚发生的激战历程。",
      dialogue: "我们真的成功跨越了绝境。",
      narration: "狂风暴雨后，阳光重洒，谱写出静谧而宏大的永恒诗篇。"
    },
    horizon: {
      title: "终极地平线",
      angle: "悠长缓慢的向后拉伸推移镜，伴随轻微暗角与流光薄雾",
      action: "群像立于巍峨高峰之上眺望远方。无边界的地平线被晨昏或落日熔金染透，画面渐隐至深邃的漆黑中，留给观众无尽的震撼与余味。",
      dialogue: "",
      narration: "自此，新纪元的宁静乐章，被不可磨灭地镂刻在万古沧海之下。"
    }
  }
};

// Fallback procedural storyboard engine for quota exceeded scenarios
function generateFallbackStoryboard(storyPremise: string, charProfile: string, sceneCount: number, aspectRatio: string, language?: string) {
  const characters = charProfile ? charProfile.trim() : "The protagonist";
  const langKey = language && fallbackTranslations[language] ? language : "English";
  const pack = fallbackTranslations[langKey];

  const stageKeys = ["awakening", "departure", "uncertainty", "breakthrough", "reflection", "horizon"];

  const scenes = [];
  for (let i = 0; i < sceneCount; i++) {
    const keyIndex = Math.min(i, stageKeys.length - 1);
    const key = stageKeys[keyIndex];
    const template = pack[key];
    const itemEn = fallbackTranslations["English"][key];
    
    const title = `${i + 1}. ${template.title}`;
    const action = `[Scene ${i + 1}] ${template.action} Crucially, our premise plays out: "${storyPremise}". Featuring context: "${characters}".`;
    const visualPrompt = `Cinematic film still. ${itemEn.title} scene illustrating the premise: "${storyPremise}". Style is highly cinematic, ${itemEn.angle}, professional color grading, photorealistic aspect ratio: ${aspectRatio}.`;

    scenes.push({
      sceneNumber: i + 1,
      title,
      action,
      cameraAngle: template.angle,
      dialogue: template.dialogue || undefined,
      narration: template.narration || undefined,
      visualPrompt,
      seedQuery: `${itemEn.title.toLowerCase().replace(/[^a-z0-9]/gi, "-")}-${i + 1}`
    });
  }

  return {
    scenes,
    quotaFallback: true
  };
}

// 1. Generate Storyboard API
app.post("/api/generate-storyboard", async (req, res) => {
  const { story_premise, char_profile, scenes, aspect_ratio, language } = req.body;
  if (!story_premise) {
    return res.status(400).json({ error: "Story premise is required" });
  }

  const sceneCount = Math.max(1, Math.min(10, Number(scenes) || 3));

  try {
    const ai = getGenAI();

    const systemInstruction = `You are a high-end film director, cinematographer, and visual storyboard expert.
Your job is to break down a story premise and its character profiles into a cohesive, highly sequential storyboard of exactly ${sceneCount} scenes.
Ensure a solid story arc (Introduction, Rising Action, Climax, Resolution) appropriate for the count.
Be descriptive and match any specific artistic styling requested in the premise (e.g., Studio Ghibli, synthwave, photorealistic, cinematic).
You MUST respond strictly with a valid JSON object matching the requested schema.

CRITICAL LANGUAGE REQUIREMENT:
You MUST output the following fields in "${language || "English"}":
- title (The scene title, e.g. "1. Kebangkitan" in Indonesian, or appropriate translation)
- action (Descriptive actions in the specified language)
- cameraAngle (Cinematography directions and angles translated to the specified language)
- dialogue (Dialogue or spoken lines, translated if applicable)
- narration (Overarching summary voice-over translated to the specified language)

BUT the following fields MUST remain in plain English (NEVER translate these to maintain compatibility with international search and image render engines):
- visualPrompt (This field must always be in English. E.g. "Cinematic shot of...")
- seedQuery (1-3 English keywords for backdrop matching, e.g., 'forest sunset' or 'cyberpunk city')`;

    const prompt = `Story Premise: ${story_premise}
${char_profile ? `Character Profile: ${char_profile}` : ""}
Generate exactly ${sceneCount} scenes for a storyboard with an aspect ratio of ${aspect_ratio}.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            scenes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  sceneNumber: { type: Type.INTEGER },
                  title: { type: Type.STRING },
                  action: { type: Type.STRING, description: "Detailed physical movement, setting details, and emotional atmosphere." },
                  cameraAngle: { type: Type.STRING, description: "Cinematography details, shot scale (e.g. wide-shot, close-up, Dutch angle) and composition instructions." },
                  dialogue: { type: Type.STRING, description: "Character dialogue, or empty if none." },
                  narration: { type: Type.STRING, description: "Narrator voiceover or overarching thematic summary." },
                  visualPrompt: { type: Type.STRING, description: "Detailed visual description including style, subject, colors, lighting, and composition to feed into an image generator." },
                  seedQuery: { type: Type.STRING, description: "1-3 precise english words representing core environment visual elements (e.g., 'rusty robot', 'dark swamp', 'golden sunset') to fetch thematic placeholders." }
                },
                required: ["sceneNumber", "title", "action", "cameraAngle", "visualPrompt", "seedQuery"]
              }
            }
          },
          required: ["scenes"]
        }
      }
    });

    const responseText = response.text;
    if (!responseText) {
      throw new Error("No text returned from Gemini model.");
    }

    const result = JSON.parse(responseText.trim());
    res.json(result);
  } catch (error: any) {
    const errString = String(error?.message || error || "");
    const isQuotaError = 
      errString.includes("429") || 
      errString.includes("quota") || 
      errString.includes("RESOURCE_EXHAUSTED") ||
      error?.status === "RESOURCE_EXHAUSTED" ||
      error?.status === 429 ||
      error?.code === 429 ||
      errString.includes("ApiError");

    if (isQuotaError || errString.includes("key") || errString.includes("API_KEY")) {
      console.warn("API limit or quota exceeded. StoryStream has seamlessly activated its Procedural Screenplay Fallback Engine.");
      const fallbackResult = generateFallbackStoryboard(story_premise, char_profile || "", sceneCount, aspect_ratio || "16:9", language);
      return res.json(fallbackResult);
    }

    console.error("Error generating storyboard:", error);
    res.status(500).json({ error: error.message || "Failed to generate storyboard" });
  }
});

// 2. Generate Image API
app.post("/api/generate-image", async (req, res) => {
  try {
    const { prompt } = req.body;

    if (!prompt) {
      return res.status(400).json({
        error: "Prompt is required"
      });
    }

    const imageUrl =
      `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}`;

    res.json({
      imageUrl
    });

  } catch (error: any) {
    console.error(error);

    res.status(500).json({
      error: "Failed generate image"
    });
  }
});

// Start server
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
