"""Génère src/content/openings.json. Toutes les lignes sont revérifiées par chess.js (src/content/openings.test.ts)."""
import json

def T(ar, fr, en=None):
    d = {"ar": ar, "fr": fr}
    if en: d["en"] = en
    return d

# --- idées de coups réutilisables -------------------------------------------
S = {
 "e4w": ("يحتل e4 المركز ويفتح الطريق للفيل والوزير.", "Le pion occupe le centre et libère le fou et la dame."),
 "e5b": ("الأسود يرد بالمثل ويتحدّى المركز.", "Noir répond de la même façon et conteste le centre."),
 "nf3w": ("الحصان يخرج إلى f3: يهاجم e5 ويقرّب التبييت.", "Le cavalier sort en f3 : il attaque e5 et prépare le roque."),
 "nc6b": ("الحصان إلى c6 يدافع عن e5 ويطوّر قطعة.", "Le cavalier en c6 défend e5 et développe une pièce."),
 "bc4w": ("الفيل إلى c4 يستهدف f7، أضعف نقطة عند الأسود.", "Le fou en c4 vise f7, le point faible des Noirs."),
 "bc5b": ("الفيل إلى c5 يرد بالمثل ويستهدف f2.", "Le fou en c5 répond et vise f2."),
 "nf6b": ("الحصان إلى f6 يطوّر قطعة ويهاجم المركز.", "Le cavalier en f6 se développe et attaque le centre."),
 "nf3b": ("الحصان إلى f6/ f3 يطوّر قطعة نحو المركز.", "Le cavalier se développe vers le centre."),
 "oow": ("التبييت: الملك في أمان والقلعة تقترب من المركز.", "Le roque met le roi à l’abri et rapproche la tour du centre."),
 "oob": ("التبييت: الأسود يؤمّن ملكه أيضًا.", "Noir met aussi son roi en sécurité."),
 "d4w": ("d4 يضرب المركز ويفتح الخطوط للقطع.", "d4 frappe le centre et ouvre les lignes."),
 "d5b": ("d5 يحتل المركز ويواجه بيدق d4.", "d5 occupe le centre et fait face au pion d4."),
 "c4w": ("c4 يهاجم المركز الأسود ويعرض بيدقًا لاستدراج d5.", "c4 attaque le centre noir et met la pression sur d5."),
 "nc3w": ("الحصان إلى c3 يدعم المركز ويطوّر قطعة.", "Le cavalier en c3 soutient le centre et se développe."),
 "e6b": ("e6 يدعم d5 ويفتح الطريق لفيل المربعات الفاتحة.", "e6 soutient d5 et ouvre la voie au fou des cases claires."),
 "be7b": ("الفيل إلى e7 يستعد للتبييت.", "Le fou en e7 prépare le roque."),
 "e3w": ("e3 يفتح الطريق لفيل f1 ويدعم المركز.", "e3 ouvre la voie au fou f1 et soutient le centre."),
 "d6b": ("d6 يدعم المركز ويفتح الطريق للفيل.", "d6 soutient le centre et ouvre la voie au fou."),
 "g6b": ("g6 يمهّد لتطوير الفيل إلى g7 (الفيانكيتو).", "g6 prépare le fianchetto du fou en g7."),
 "bg7b": ("الفيل إلى g7 يراقب القطر الطويل.", "Le fou en g7 surveille la grande diagonale."),
 "be2w": ("الفيل إلى e2 يطوّر قطعة ويستعد للتبييت.", "Le fou en e2 se développe et prépare le roque."),
 "bg5w": ("الفيل إلى g5 يضغط على الحصان f6 المدافع عن d5/e4.", "Le fou en g5 clouant la pression sur le cavalier f6."),
 "bf5b": ("الفيل يخرج إلى f5 قبل e6 لكي لا يُحبس خلف البيادق.", "Le fou sort en f5 avant e6 pour ne pas rester enfermé."),
 "c6b": ("c6 يدعم d5 ويعدّ قاعدة صلبة.", "c6 soutient d5 et prépare une structure solide."),
}
def I(k): return S[k]

def op(id, side, level, eco, name, history, line, variations, mistakes, exercises):
    return {
        "id": id, "side": side, "level": level, "eco": eco, "name": T(*name), "history": T(*history),
        "line": [{"san": s, "idea": T(*i)} for s, i in line],
        "variations": [{"name": T(*v[0]), "moves": v[1].split(), "note": T(*v[2])} for v in variations],
        "mistakes": [T(*m) for m in mistakes],
        "exercises": exercises,
    }

# plies d'exercice : (niveau, ply) – le ply est l'index du coup à deviner dans la ligne principale
def exs(side):
    own = [i for i in range(10) if (i % 2 == 0) == (side == "white")]
    return [{"level": 1, "ply": own[0]}, {"level": 1, "ply": own[1]}, {"level": 2, "ply": own[2]},
            {"level": 3, "ply": own[3]}, {"level": 3, "ply": own[4]}]

O = []
# ============================ BLANCS ======================================
O.append(op("italian", "white", 1, "C50", ("الافتتاحية الإيطالية", "Partie italienne", "Italian Game"),
 ("من أقدم الافتتاحيات المعروفة، وقد حلّلها لاعبو القرن السادس عشر. هدفها تطوير سريع واستهداف f7.", "L’une des plus anciennes ouvertures connues, analysée dès le XVIe siècle. Elle vise un développement rapide et la case f7."),
 [("e4", I("e4w")), ("e5", I("e5b")), ("Nf3", I("nf3w")), ("Nc6", I("nc6b")), ("Bc4", I("bc4w")), ("Bc5", I("bc5b")),
  ("c3", ("c3 يحضّر d4 لبناء مركز قوي من بيدقين.", "c3 prépare d4 pour construire un grand centre de pions.")), ("Nf6", I("nf6b")),
  ("d4", ("d4 يكسر المركز الأسود ويفتح اللعب.", "d4 casse le centre noir et ouvre le jeu.")), ("exd4", ("الأسود يأخذ؛ وبعد cxd4 يتحرك الفيل b4 مع كش.", "Noir prend ; après cxd4 le fou noir peut donner échec en b4."))],
 [(("لعبة إيفانز", "Gambit Evans"), "e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Ba5 d4 d6", ("يضحّي الأبيض ببيدق مقابل مركز وتطوير سريع.", "Blanc sacrifie un pion contre le centre et le développement.")),
  (("لعبة الحصانين", "Défense des deux cavaliers"), "e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Na5", ("الأسود يرد بـ Nf6 بدل الفيل ويقبل الصراع.", "Noir développe le cavalier au lieu du fou et accepte la lutte."))],
 [(("تحريك الحصان إلى g5 مبكرًا دون دعم لا يعطي شيئًا إذا دافع الأسود جيدًا.", "Jouer Cg5 trop tôt sans soutien ne mène à rien si Noir se défend bien.")),
  (("نسيان التبييت: الملك في الوسط يتعرض للخطر.", "Oublier de roquer : le roi au centre est en danger."))], exs("white")))

O.append(op("ruylopez", "white", 2, "C60", ("روي لوبيز (الافتتاحية الإسبانية)", "Partie espagnole (Ruy Lopez)", "Ruy Lopez"),
 ("سُميت باسم القس الإسباني روي لوبيز دي سيغورا في القرن السادس عشر. تضغط على الحصان الذي يحمي e5.", "Nommée d’après le prêtre espagnol Ruy López de Segura (XVIe siècle). Elle met la pression sur le cavalier qui défend e5."),
 [("e4", I("e4w")), ("e5", I("e5b")), ("Nf3", I("nf3w")), ("Nc6", I("nc6b")),
  ("Bb5", ("الفيل إلى b5 يضغط على الحصان c6 الذي يحمي e5.", "Le fou en b5 attaque le cavalier c6, défenseur de e5.")),
  ("a6", ("a6 يسأل الفيل ماذا سيفعل: التبادل أو التراجع.", "a6 demande au fou de se décider : échanger ou reculer.")),
  ("Ba4", ("الفيل يتراجع ويحتفظ بالضغط.", "Le fou se retire en gardant la pression.")), ("Nf6", I("nf6b")),
  ("O-O", I("oow")), ("Be7", I("be7b"))],
 [(("الدفاع البرليني", "Défense berlinoise"), "e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4 d4 Nd6", ("دفاع صلب جدًا يُلعب على أعلى مستوى.", "Une défense très solide, jouée au plus haut niveau.")),
  (("التبادل", "Variante d’échange"), "e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6 O-O", ("الأبيض يبدّل ويُضعف بيادق الأسود.", "Blanc échange et abîme la structure de pions noire."))],
 [(("تبديل الفيل على c6 مبكرًا دون هدف يتخلّى عن زوج الفيلين.", "Échanger le fou en c6 sans plan abandonne la paire de fous.")),
  (("الاعتقاد أن e5 يسقط فورًا: Bxc6 ثم Nxe5 يُرد عليه بـ Qd4.", "Croire que e5 tombe tout de suite : après Fxc6 Cxe5, Dd4 rétablit l’équilibre."))], exs("white")))

O.append(op("scotch", "white", 2, "C45", ("لعبة سكوتش", "Partie écossaise", "Scotch Game"),
 ("اشتهرت بعد مباراة المراسلة بين إدنبرة ولندن عام 1824. يفتح الأبيض المركز مباشرة.", "Popularisée par le match par correspondance Édimbourg–Londres en 1824. Blanc ouvre le centre immédiatement."),
 [("e4", I("e4w")), ("e5", I("e5b")), ("Nf3", I("nf3w")), ("Nc6", I("nc6b")),
  ("d4", ("d4 يفتح المركز مبكرًا ويستغل تفوق التطوير.", "d4 ouvre le centre tôt pour profiter du développement.")),
  ("exd4", ("الأسود يأخذ البيدق.", "Noir prend le pion.")), ("Nxd4", ("الحصان يستعيد البيدق ويحتل مركزًا قويًا.", "Le cavalier reprend et s’installe au centre.")),
  ("Nf6", I("nf6b")), ("Nxc6", ("الأبيض يبدّل الحصان المتمركز ليُفسد بيادق الأسود.", "Blanc échange le cavalier central pour abîmer les pions noirs.")),
  ("bxc6", ("الأسود يستعيد بالبيدق ويحصل على مركز بيادق قوي.", "Noir reprend du pion et garde un centre de pions."))],
 [(("لعبة سكوتش مع الفيل", "Gambit écossais"), "e4 e5 Nf3 Nc6 d4 exd4 Bc4 Bc5 O-O d6 c3 Nf6", ("الأبيض يطوّر بسرعة مقابل بيدق.", "Blanc se développe vite pour un pion.")),
  (("متابعة e5", "Continuation 6.e5"), "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6 e5 Qe7 Qe2 Nd5", ("الأبيض يطرد الحصان ويحصل على مساحة.", "Blanc chasse le cavalier et gagne de l’espace."))],
 [(("الإسراع بالوزير: يمكن مطاردتها بقطع صغيرة.", "Sortir la dame trop tôt : elle sera chassée par les pièces mineures.")),
  (("نسيان استرجاع البيدق على d4 بعد الأخذ.", "Oublier de reprendre le pion en d4 après la prise."))], exs("white")))

O.append(op("vienna", "white", 2, "C25", ("لعبة فيينا", "Partie viennoise", "Vienna Game"),
 ("اشتهرت في بطولات فيينا بين القرنين التاسع عشر والعشرين. يدعم الأبيض بالحصان c3 قبل f4.", "Rendue célèbre par les tournois viennois. Blanc développe le cavalier c3 avant de jouer f4."),
 [("e4", I("e4w")), ("e5", I("e5b")), ("Nc3", ("الحصان إلى c3 يدعم e4 ويمهّد لـ f4.", "Le cavalier en c3 soutient e4 et prépare f4.")),
  ("Nf6", I("nf6b")), ("f4", ("f4 هجوم على المركز (لعبة فيينا).", "f4 attaque le centre (Gambit viennois).")),
  ("d5", ("d5 رد مركزي مباشر.", "d5 : réaction centrale directe.")), ("fxe5", ("الأبيض يأخذ ويفتح خط f.", "Blanc prend et ouvre la colonne f.")),
  ("Nxe4", ("الحصان يأخذ e4 ويقفز إلى مركز قوي.", "Le cavalier prend e4 et s’installe au centre.")), ("Nf3", ("الحصان إلى f3 يطوّر قطعة ويدعم e5.", "Cf3 développe et soutient e5.")),
  ("Be7", I("be7b"))],
 [(("فيينا مع g3", "Vienne avec g3"), "e4 e5 Nc3 Nf6 g3 d5 exd5 Nxd5 Bg2 Nxc3 bxc3", ("نسخة هادئة: الفيل على القطر الطويل.", "Version calme : le fou occupe la grande diagonale."))],
 [(("لعب f4 دون استعداد: الملك يضعف.", "Jouer f4 sans préparation : le roi s’affaiblit.")),
  (("نسيان أن بيدق e4 قد يُهاجَم بعد f4.", "Oublier que le pion e4 peut être attaqué après f4."))], exs("white")))

O.append(op("queensgambit", "white", 1, "D20", ("لعبة وزير (الجامبي)", "Gambit dame accepté", "Queen's Gambit Accepted"),
 ("من أقدم وأشهر الافتتاحيات؛ يعرض الأبيض بيدق c4 للسيطرة على المركز. (ويظهر المرفوض ضمن دفاعات الأسود.)", "Parmi les plus anciennes et les plus connues ; Blanc offre le pion c4 pour dominer le centre. (Le gambit refusé figure dans les défenses noires.)"),
 [("d4", I("d4w")), ("d5", I("d5b")), ("c4", I("c4w")), ("dxc4", ("الأسود يقبل البيدق ويتخلى عن المركز.", "Noir accepte le pion et abandonne le centre.")),
  ("Nf3", ("الحصان إلى f3 يطوّر قطعة ويستعد لاسترجاع c4.", "Cf3 se développe et prépare la reprise de c4.")), ("Nf6", I("nf6b")),
  ("e3", I("e3w")), ("e6", I("e6b")), ("Bxc4", ("الفيل يسترجع البيدق بتطوير نشط.", "Le fou reprend le pion en se développant.")),
  ("c5", ("c5 يضرب مركز الأبيض بحثًا عن الندية.", "c5 attaque le centre blanc pour égaliser."))],
 [(("3.e3 e5", "3.e3 e5"), "d4 d5 c4 dxc4 e3 e5 Bxc4 exd4 exd4", ("الأسود يحاول المركز فورًا.", "Noir riposte aussitôt au centre.")),
  (("3...a6", "3...a6"), "d4 d5 c4 dxc4 Nf3 a6 e3 Bg4 Bxc4 e6", ("a6 يمنع Nb5 ويحضّر b5.", "a6 empêche Cb5 et prépare b5."))],
 [(("ظن أن البيدق c4 لن يُسترجع: يعود الأبيض بسهولة.", "Croire que le pion c4 ne sera pas repris : Blanc le récupère facilement.")),
  (("تأخير التطوير ومحاولة الاحتفاظ بالبيدق بـ b5.", "Retarder le développement pour garder le pion avec b5."))], exs("white")))

O.append(op("english", "white", 2, "A20", ("الافتتاحية الإنجليزية", "Partie anglaise", "English Opening"),
 ("سُميت لأن هوارد ستونتون لعبها في مباراته ضد سان أمان عام 1843. يتحكم الأبيض في d5 من الجانب.", "Nommée ainsi car Howard Staunton la joua contre Saint-Amant en 1843. Blanc contrôle d5 depuis le flanc."),
 [("c4", ("c4 يراقب d5 من الجناح ويبقي الخيارات مفتوحة.", "c4 contrôle d5 depuis l’aile et garde les options ouvertes.")), ("e5", ("e5 يحتل المركز (الصقلي المقلوب).", "e5 prend le centre (Sicilienne inversée).")),
  ("Nc3", I("nc3w")), ("Nf6", I("nf6b")), ("Nf3", ("الحصان إلى f3 يهاجم e5.", "Cf3 attaque e5.")), ("Nc6", I("nc6b")),
  ("g3", ("g3 يمهّد لفيانكيتو الفيل.", "g3 prépare le fianchetto du fou.")), ("d5", ("d5 يكسر المركز بالمواجهة.", "d5 conteste le centre.")),
  ("cxd5", ("الأبيض يفتح خط c.", "Blanc ouvre la colonne c.")), ("Nxd5", ("الحصان يستعيد البيدق ويحتل d5.", "Le cavalier reprend et occupe d5."))],
 [(("الإنجليزية مع c5", "Symétrique avec c5"), "c4 c5 Nf3 Nf6 Nc3 Nc6 g3 d5 cxd5 Nxd5", ("ردّ متماثل وعمق استراتيجي.", "Réponse symétrique, jeu stratégique.")),
  (("مع Nf6 و e6", "Avec Cf6 et e6"), "c4 Nf6 Nc3 e6 Nf3 d5 d4 Be7", ("تتحول غالبًا إلى لعبة الوزير.", "Se transpose souvent dans un jeu de dame."))],
 [(("تجاهل المركز تمامًا: يجب إيجاد خطة ضد e5.", "Ignorer le centre : il faut un plan contre e5.")),
  (("تحريك g3 قبل تطوير الحصانين.", "Jouer g3 avant de développer les cavaliers."))], exs("white")))

O.append(op("reti", "white", 3, "A09", ("افتتاحية ريتي", "Ouverture Réti", "Réti Opening"),
 ("سُميت باسم ريتشارد ريتي، من أعلام المدرسة الحديثة في العشرينيات: تحكّم في المركز من بعيد.", "Nommée d’après Richard Réti, figure de l’école hypermoderne des années 1920 : contrôler le centre à distance."),
 [("Nf3", ("الحصان إلى f3 يراقب المركز ويحافظ على المرونة.", "Cf3 surveille le centre et garde de la souplesse.")), ("d5", I("d5b")), ("c4", I("c4w")), ("e6", I("e6b")),
  ("g3", ("g3 يعدّ فيانكيتو الفيل.", "g3 prépare le fianchetto.")), ("Nf6", I("nf6b")), ("Bg2", ("الفيل على القطر الطويل يضغط على d5.", "Le fou sur la grande diagonale pèse sur d5.")),
  ("Be7", I("be7b")), ("O-O", I("oow")), ("O-O", I("oob"))],
 [(("2...d4", "2...d4"), "Nf3 d5 c4 d4 e3 Nc6 exd4 Nxd4 Nxd4 Qxd4", ("الأسود يتقدم في المركز.", "Noir gagne de l’espace au centre.")),
  (("مع g3 مبكرًا", "Avec g3 tôt"), "Nf3 d5 g3 Nf6 Bg2 c6 O-O Bg4 d3 Nbd7", ("نسخة هادئة.", "Version tranquille."))],
 [(("لعب e3 المتأخر الذي يحبس الفيل c1.", "Jouer e3 tard et enfermer le fou c1.")),
  (("نسيان أن d5 يجب الضغط عليه بـ c4.", "Oublier que d5 doit être attaqué par c4."))], exs("white")))

O.append(op("kingsgambit", "white", 3, "C30", ("لعبة الملك (الجامبي)", "Gambit du roi", "King's Gambit"),
 ("افتتاحية رومانسية قديمة اشتهرت في القرن التاسع عشر؛ يضحّي الأبيض ببيدق f لفتح خط f والهجوم.", "Ouverture romantique très ancienne, célèbre au XIXe siècle ; Blanc sacrifie le pion f pour ouvrir la colonne f et attaquer."),
 [("e4", I("e4w")), ("e5", I("e5b")), ("f4", ("f4 يعرض بيدقًا لفتح خط f وإزاحة e5.", "f4 offre un pion pour ouvrir la colonne f et chasser e5.")),
  ("exf4", ("الأسود يقبل البيدق.", "Noir accepte le pion.")), ("Nf3", ("الحصان يطوّر قطعة ويمنع Qh4+.", "Le cavalier se développe et empêche Dh4+.")),
  ("g5", ("g5 يدافع عن البيدق f4.", "g5 défend le pion f4.")), ("h4", ("h4 يهاجم سلسلة البيادق.", "h4 attaque la chaîne de pions.")), ("g4", ("g4 يطرد الحصان.", "g4 chasse le cavalier.")),
  ("Ne5", ("الحصان إلى e5 مركز قوي.", "Le cavalier s’installe en e5.")), ("Nf6", I("nf6b"))],
 [(("فالكبير", "Contre-gambit Falkbeer"), "e4 e5 f4 d5 exd5 e4 d3 Nf6 dxe4 Nxe4", ("الأسود يرد بهجوم مركزي.", "Noir contre-attaque au centre.")),
  (("دفاع فيشر", "Défense avec ...d6"), "e4 e5 f4 exf4 Nf3 d6 d4 g5 h4 g4 Ng1", ("خطة أكثر مرونة للأسود.", "Plan plus souple pour Noir."))],
 [(("نسيان تطوير القطع والاكتفاء بالهجوم على f.", "Ne penser qu’à la colonne f sans développer ses pièces.")),
  (("إهمال أمان الملك بعد f4.", "Négliger la sécurité du roi après f4."))], exs("white")))

# ============================ NOIRS =======================================
O.append(op("sicilian", "black", 2, "B90", ("الدفاع الصقلي", "Défense sicilienne", "Sicilian Defense"),
 ("ورد ذكره عند مؤلفين إيطاليين منذ القرن السادس عشر. هو الدفاع الأكثر لعبًا ضد e4 لأنه يخلق عدم توازن.", "Cité par des auteurs italiens dès le XVIe siècle. C’est la défense la plus jouée contre e4 car elle crée du déséquilibre."),
 [("e4", I("e4w")), ("c5", ("c5 يهاجم d4 دون أن يقلّد الأبيض.", "c5 attaque d4 sans imiter Blanc.")), ("Nf3", I("nf3w")), ("d6", I("d6b")),
  ("d4", I("d4w")), ("cxd4", ("الأسود يبدّل بيدق جناح بوسطى (c مقابل d).", "Noir échange un pion de flanc contre un pion central.")),
  ("Nxd4", ("الحصان يسترجع ويحتل المركز.", "Le cavalier reprend et occupe le centre.")), ("Nf6", ("الحصان إلى f6 يهاجم e4.", "Cf6 attaque e4.")),
  ("Nc3", I("nc3w")), ("a6", ("a6 (ناجدورف) يمنع Nb5/Bb5 ويحضّر b5.", "a6 (Najdorf) empêche Cb5/Fb5 et prépare b5."))],
 [(("التنين", "Dragon"), "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7 f3 O-O", ("فيانكيتو الفيل إلى g7.", "Fianchetto du fou en g7.")),
  (("ريختر-راوزر", "Richter-Rauzer"), "e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 d6 Bg5 e6 Qd2 a6", ("لعبة هجومية حادة.", "Jeu tranchant et attaquant."))],
 [(("لعب ...e5 الخاطئ بعد d4 دون تحضير: يترك d5 ضعيفًا.", "Jouer ...e5 trop tôt : la case d5 devient faible.")),
  (("ترك الوزير يخرج لأكل البيادق الجانبية.", "Sortir la dame pour manger des pions de flanc."))], exs("black")))

O.append(op("french", "black", 1, "C11", ("الدفاع الفرنسي", "Défense française", "French Defense"),
 ("سُمّي بعد مباراة بين باريس ولندن (1834). بنية صلبة، وفيل المربعات الفاتحة هو المشكلة الدائمة.", "Nommée d’après le match Paris–Londres (1834). Structure solide, le fou des cases claires est le problème classique."),
 [("e4", I("e4w")), ("e6", ("e6 يحضّر d5 ببنية صلبة.", "e6 prépare d5 avec une structure solide.")), ("d4", I("d4w")), ("d5", I("d5b")),
  ("Nc3", I("nc3w")), ("Nf6", I("nf6b")), ("Bg5", I("bg5w")), ("Be7", ("الفيل يفك الكسر ويدعم المركز.", "Le fou rompt le clouage et soutient le centre.")),
  ("e5", ("e5 يطرد الحصان f6 ويكسب مساحة.", "e5 chasse le cavalier f6 et gagne de l’espace.")), ("Nfd7", ("الحصان يتراجع ويستعد للهجوم على d4.", "Le cavalier se replie et vise d4."))],
 [(("وينافر", "Winawer"), "e4 e6 d4 d5 Nc3 Bb4 e5 c5 a3 Bxc3+ bxc3", ("لعبة حادة وبنية بيادق غير متوازنة.", "Jeu tranchant, structures déséquilibrées.")),
  (("المتقدم", "Variante d’avance"), "e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6", ("الأسود يضرب مركز الأبيض بـ c5.", "Noir attaque le centre blanc par c5."))],
 [(("نسيان فيل c8 المحبوس خلف e6.", "Oublier le fou c8 enfermé derrière e6.")),
  (("تجاهل ضرب القاعدة d4 بـ c5.", "Ne pas attaquer la base d4 par c5."))], exs("black")))

O.append(op("carokann", "black", 1, "B18", ("دفاع كارو-كان", "Défense Caro-Kann", "Caro-Kann Defense"),
 ("سُمّي باسم هوراشيو كارو وماركوس كان اللذين حلّلاه عام 1886. صلب وآمن: الفيل c8 يخرج قبل e6.", "Nommée d’après Horatio Caro et Marcus Kann (1886). Solide : le fou c8 sort avant e6."),
 [("e4", I("e4w")), ("c6", I("c6b")), ("d4", I("d4w")), ("d5", I("d5b")), ("Nc3", I("nc3w")),
  ("dxe4", ("الأسود يبدّل البيدق المركزي لتخفيف التوتر.", "Noir échange le pion central pour relâcher la tension.")),
  ("Nxe4", ("الحصان يسترجع ويحتل المركز.", "Le cavalier reprend et occupe le centre.")), ("Bf5", I("bf5b")),
  ("Ng3", ("الحصان يطرد الفيل.", "Le cavalier chasse le fou.")), ("Bg6", ("الفيل يتراجع بأمان ويبقى نشطًا.", "Le fou se replie en restant actif."))],
 [(("المتقدم", "Variante d’avance"), "e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5", ("الأسود يخرج الفيل ثم يضرب بـ c5.", "Noir sort le fou puis frappe avec c5.")),
  (("بانوف", "Attaque Panov"), "e4 c6 d4 d5 exd5 cxd5 c4 Nf6 Nc3 e6", ("بنية بيادق معزولة محتملة.", "Structure à pion isolé possible."))],
 [(("تحريك e6 قبل إخراج الفيل c8.", "Jouer e6 avant de sortir le fou c8.")),
  (("إضاعة الوقت بنقلات الوزير المبكرة.", "Perdre du temps avec des coups de dame précoces."))], exs("black")))

O.append(op("scandinavian", "black", 1, "B01", ("الدفاع الإسكندنافي", "Défense scandinave", "Scandinavian Defense"),
 ("من أقدم الدفاعات المعروفة؛ يضرب الأسود e4 مباشرة بـ d5 ويخرج الوزير مبكرًا.", "L’une des plus anciennes défenses ; Noir attaque e4 immédiatement avec d5."),
 [("e4", I("e4w")), ("d5", ("d5 يهاجم e4 مباشرة.", "d5 attaque directement e4.")), ("exd5", ("الأبيض يأخذ البيدق.", "Blanc prend le pion.")),
  ("Qxd5", ("الوزير تسترجع البيدق وتصبح في المركز.", "La dame reprend et s’installe au centre.")), ("Nc3", ("الحصان يكسب وقتًا بمهاجمة الوزير.", "Le cavalier gagne un temps en attaquant la dame.")),
  ("Qa5", ("الوزير إلى a5 بأمان وتضغط على c3.", "La dame va en a5, en sécurité, et pèse sur c3.")), ("d4", I("d4w")), ("Nf6", I("nf6b")),
  ("Nf3", I("nf3w")), ("c6", I("c6b"))],
 [(("2...Nf6", "2...Cf6"), "e4 d5 exd5 Nf6 d4 Nxd5 Nf3 g6", ("الأسود يسترجع بالحصان.", "Noir reprend avec le cavalier.")),
  (("الخط الرئيسي موسّعًا", "Ligne principale prolongée"), "e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3 c6 Bc4 Bf5 Bd2 e6", ("الأسود يُخرج الفيل f5 قبل e6.", "Noir sort le fou en f5 avant de jouer e6."))],
 [(("تحريك الوزير أكثر من مرة دون تطوير.", "Déplacer la dame plusieurs fois sans se développer.")),
  (("نسيان أن الوزير يمكن مطاردتها بالحصان.", "Oublier que la dame peut être chassée par un cavalier."))], exs("black")))

O.append(op("pirc", "black", 2, "B08", ("دفاع بيرتس", "Défense Pirc", "Pirc Defense"),
 ("سُمّي باسم الأستاذ السلوفيني فاسيا بيرتس (منتصف القرن العشرين). يترك الأسود المركز للأبيض ثم يهاجمه.", "Nommée d’après le grand maître slovène Vasja Pirc. Noir laisse le centre à Blanc puis l’attaque."),
 [("e4", I("e4w")), ("d6", I("d6b")), ("d4", I("d4w")), ("Nf6", I("nf6b")), ("Nc3", I("nc3w")), ("g6", I("g6b")),
  ("Nf3", I("nf3w")), ("Bg7", I("bg7b")), ("Be2", I("be2w")), ("O-O", I("oob"))],
 [(("الهجوم النمساوي", "Attaque autrichienne"), "e4 d6 d4 Nf6 Nc3 g6 f4 Bg7 Nf3 O-O Bd3 Na6", ("الأبيض يبني مركزًا ضخمًا.", "Blanc bâtit un énorme centre.")),
  (("نظام 150", "Système 150"), "e4 d6 d4 Nf6 Nc3 g6 Be3 c6 Qd2 b5", ("الأبيض يستعد للتبييت الطويل.", "Blanc se prépare au grand roque."))],
 [(("ترك الأبيض يبني مركزًا ضخمًا دون هجوم مضاد بـ c5 أو e5.", "Laisser Blanc construire un centre énorme sans contre-attaque par c5 ou e5.")),
  (("تأخير التبييت.", "Retarder le roque."))], exs("black")))

O.append(op("kingsindian", "black", 3, "E92", ("الدفاع الهندي الملكي", "Défense est-indienne", "King's Indian Defense"),
 ("افتتاحية حديثة اشتهرت في خمسينيات القرن العشرين؛ يسمح الأسود للأبيض بمركز كبير ثم يهاجمه.", "Ouverture hypermoderne popularisée dans les années 1950 ; Noir laisse un grand centre puis l’attaque."),
 [("d4", I("d4w")), ("Nf6", I("nf6b")), ("c4", I("c4w")), ("g6", I("g6b")), ("Nc3", I("nc3w")), ("Bg7", I("bg7b")),
  ("e4", ("الأبيض يبني مركزًا قويًا بالبيادق d4 و c4 و e4.", "Blanc forme un grand centre c4-d4-e4.")), ("d6", I("d6b")),
  ("Nf3", I("nf3w")), ("O-O", I("oob"))],
 [(("ساميش", "Variante Sämisch"), "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f3 O-O Be3 e5", ("f3 يدعم e4 والأسود يضرب بـ e5.", "f3 soutient e4 et Noir frappe avec e5.")),
  (("الفيانكيتو", "Fianchetto"), "d4 Nf6 c4 g6 g3 Bg7 Bg2 O-O Nc3 d6 Nf3 Nbd7", ("لعبة أهدأ بالفيلين على القطر.", "Jeu plus calme avec les fous en fianchetto."))],
 [(("مهاجمة المركز قبل إنهاء التطوير.", "Attaquer le centre avant d’avoir fini de se développer.")),
  (("نسيان التبييت قبل بدء الهجوم على الجناح.", "Oublier de roquer avant l’attaque sur l’aile."))], exs("black")))

O.append(op("qgd", "black", 2, "D37", ("رفض لعبة الوزير", "Gambit dame refusé", "Queen's Gambit Declined"),
 ("من أصلب الدفاعات: يتمسك الأسود بالبيدق d5 ويبني مركزًا متينًا.", "Une des défenses les plus solides : Noir garde le pion d5 et bâtit un centre robuste."),
 [("d4", I("d4w")), ("d5", I("d5b")), ("c4", I("c4w")), ("e6", ("e6 يدعم d5 دون أن يقبل البيدق.", "e6 soutient d5 sans accepter le pion.")), ("Nc3", I("nc3w")),
  ("Nf6", I("nf6b")), ("Bg5", I("bg5w")), ("Be7", I("be7b")), ("e3", I("e3w")), ("O-O", I("oob"))],
 [(("التبادل", "Variante d’échange"), "d4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 Be7 e3 c6", ("بنية بيادق واضحة وخطط معروفة.", "Structure claire et plans connus.")),
  (("مع Nf3 و Bf4", "Avec Cf3 et Ff4"), "d4 d5 c4 e6 Nc3 Nf6 Nf3 Be7 Bf4 O-O e3", ("الأبيض يتجنب Bg5 ويطوّر بهدوء.", "Blanc évite Fg5 et se développe calmement."))],
 [(("فيل c8 محبوس: يجب إيجاد خطة لتحريره بـ c5 أو b6.", "Le fou c8 reste enfermé : il faut le libérer par c5 ou b6.")),
  (("تبديل الأفيال دون ضرورة والتخلي عن المركز.", "Échanger les fous sans raison et lâcher le centre."))], exs("black")))

O.append(op("slav", "black", 2, "D11", ("الدفاع السلافي", "Défense slave", "Slav Defense"),
 ("سُمّي لأن أساتذة سلافيين (من تشيكيا وغيرها) طوّروه في عشرينيات القرن العشرين. يدعم d5 بـ c6 ويُبقي الفيل حرًا.", "Nommée car développée par des maîtres slaves dans les années 1920. c6 soutient d5 et laisse le fou libre."),
 [("d4", I("d4w")), ("d5", I("d5b")), ("c4", I("c4w")), ("c6", I("c6b")), ("Nf3", I("nf3w")), ("Nf6", I("nf6b")),
  ("Nc3", I("nc3w")), ("dxc4", ("الأسود يقبل البيدق مع دعم b5.", "Noir prend le pion avec soutien en b5.")),
  ("a4", ("a4 يمنع ...b5 ويحافظ على استرجاع البيدق.", "a4 empêche ...b5 et prépare la reprise du pion.")), ("Bf5", I("bf5b"))],
 [(("التبادل", "Variante d’échange"), "d4 d5 c4 c6 cxd5 cxd5 Nc3 Nf6 Bf4 Nc6", ("بنية متماثلة وخطط واضحة.", "Structure symétrique, plans clairs.")),
  (("مع e3", "Avec e3"), "d4 d5 c4 c6 Nf3 Nf6 e3 Bf5 Nc3 e6 Nh4 Bg6", ("الأسود يخرج الفيل قبل e6.", "Noir sort le fou avant e6."))],
 [(("تحريك e6 قبل الفيل c8.", "Jouer e6 avant le fou c8.")),
  (("التمسك بالبيدق c4 بأي ثمن.", "Vouloir garder à tout prix le pion c4."))], exs("black")))

O.append(op("nimzo", "black", 3, "E32", ("الدفاع الهندي النمزوفيتشي", "Défense Nimzo-indienne", "Nimzo-Indian Defense"),
 ("ابتكرها آرون نيمتسوفيتش في العشرينيات. الفيل b4 يضغط على c3 ويمنع e4.", "Imaginée par Aron Nimzowitsch dans les années 1920. Le fou b4 cloue c3 et empêche e4."),
 [("d4", I("d4w")), ("Nf6", I("nf6b")), ("c4", I("c4w")), ("e6", ("e6 يفتح الطريق للفيل ويحضّر التبييت.", "e6 ouvre la voie au fou et prépare le roque.")), ("Nc3", I("nc3w")),
  ("Bb4", ("الفيل يضغط على c3 ويمنع e4 (التثبيت).", "Le fou cloue c3 et empêche e4.")), ("e3", ("e3 يؤمّن المركز ويفتح الفيل f1.", "e3 renforce le centre et libère le fou f1.")), ("O-O", I("oob")),
  ("Bd3", ("الفيل إلى d3 يطوّر قطعة نحو الملك.", "Le fou en d3 vise le roque adverse.")), ("d5", ("d5 يتحدّى المركز.", "d5 conteste le centre."))],
 [(("الكلاسيكية", "Variante classique"), "d4 Nf6 c4 e6 Nc3 Bb4 Qc2 O-O a3 Bxc3+ Qxc3 b6", ("الأبيض يتفادى تضاعف البيادق.", "Blanc évite les pions doublés.")),
  (("ساميش", "Variante Sämisch"), "d4 Nf6 c4 e6 Nc3 Bb4 a3 Bxc3+ bxc3 c5", ("الأبيض يتقبل بيادق مضاعفة مقابل الفيلين.", "Blanc accepte les pions doublés pour la paire de fous."))],
 [(("تبديل الفيل b4 على c3 دون سبب.", "Échanger le fou b4 en c3 sans raison.")),
  (("نسيان أن e4 ممنوع بسبب التثبيت.", "Oublier que e4 est gêné par le clouage."))], exs("black")))

with open("src/content/openings.json", "w", encoding="utf-8") as f:
    json.dump({"openings": O}, f, ensure_ascii=False, indent=1)
print(len(O), "ouvertures")
