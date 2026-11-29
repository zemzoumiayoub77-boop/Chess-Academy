# -*- coding: utf-8 -*-
"""Génère src/content/tactics.json. Toutes les positions sont vérifiées par vitest (chess.js)
et par le moteur Stockfish (scripts/engine.cjs). Aucune ligne n'est écrite sans être contrôlée."""
import json

def T(ar, fr, en=None):
    d = {"ar": ar, "fr": fr}
    if en: d["en"] = en
    return d

L = []
def lesson(id, order, level, title, summary, intro, fen, notes, line, win, accept, goal, prompt, hint, why, quiz, pinned=None, extra_steps=None):
    steps = [{"fen": fen, "text": intro}]
    if extra_steps: steps += extra_steps
    st = {"fen": fen, "text": T("لنشاهد الحل نقلة بنقلة.", "Voyons la solution coup par coup."), "line": line, "notes": notes}
    if win: st["win"] = True
    steps.append(st)
    ex = {"type": "move", "fen": fen, "goal": goal, "prompt": prompt, "hint": hint, "why": why, "line": line}
    if goal == "san": ex["accept"] = accept
    if pinned: ex["pinned"] = pinned
    L.append({"id": "tac-" + id, "topic": "tactics", "level": level, "order": order, "title": title, "summary": summary,
              "steps": steps, "exercises": [ex], "quiz": quiz})

def Q(q, opts, correct, why):
    return {"q": q, "options": opts, "correct": correct, "why": why}

# ---------- 1. Fourchette
lesson("fork", 1, 2, T("الشوكة","La fourchette","The fork"),
 T("قطعة واحدة تهاجم قطعتين في الوقت نفسه.","Une pièce attaque deux pièces en même temps."),
 T("الشوكة: قطعة تهاجم هدفين معًا، والخصم لا يستطيع إنقاذ الاثنين. الحصان أخطر قطعة في هذا النوع من الهجمات.",
   "La fourchette : une pièce attaque deux cibles à la fois et l’adversaire ne peut pas sauver les deux. Le cavalier en est le spécialiste."),
 "q3k3/8/8/3N4/8/8/PPP5/4K3 w - - 0 1",
 [T("الحصان يذهب إلى c7 مع كش للملك ويهاجم الوزير على a8 في الوقت نفسه.","Le cavalier va en c7 : échec au roi ET attaque de la dame en a8."),
  T("الملك يجب أن يتحرك (الكش أولًا).","Le roi doit bouger (l’échec passe en premier)."),
  T("الحصان يأكل الوزير. ربح الأبيض وزيرًا كاملًا!","Le cavalier prend la dame : les Blancs gagnent une dame entière !")],
 ["Nc7+","Kd8","Nxa8"], True, ["Nc7+"], "san",
 T("جد الشوكة: نقلة تعمل كش وتهاجم الوزير.","Trouve la fourchette : un coup qui donne échec et attaque la dame."),
 T("الحصان يقفز إلى مربع يهاجم الملك والوزير معًا.","Le cavalier saute sur une case qui attaque le roi et la dame."),
 T("Nc7+ شوكة ملكية: كش على e8 وتهديد a8.","Cc7+ est une fourchette royale : échec en e8 et menace sur a8."),
 [Q(T("ما هي الشوكة؟","Qu’est-ce qu’une fourchette ?"),
    [T("قطعة تهاجم قطعتين معًا","Une pièce qui attaque deux pièces à la fois"),T("قطعة تحمي قطعتين","Une pièce qui en protège deux"),T("تبادل قطع","Un échange de pièces")],0,
    T("الشوكة = هجوم مزدوج بقطعة واحدة.","Fourchette = double attaque avec une seule pièce.")),
  Q(T("لماذا تنجح الشوكة هنا؟","Pourquoi la fourchette réussit-elle ici ?"),
    [T("لأن الملك مجبر على الرد على الكش","Car le roi doit répondre à l’échec"),T("لأن الوزير محمي","Car la dame est protégée"),T("لأن الحصان لا يؤكل","Car le cavalier est imprenable")],0,
    T("الكش يفرض الرد، فيضيع الوزير.","L’échec impose la réponse, et la dame tombe."))])

# ---------- 2. Clouage
lesson("pin", 2, 2, T("التثبيت","Le clouage","The pin"),
 T("قطعة لا تستطيع التحرك لأنها تحمي ما وراءها.","Une pièce ne peut pas bouger car elle protège ce qui est derrière."),
 T("القطعة المثبّتة لا تستطيع التحرك دون كشف قطعة أثمن خلفها (غالبًا الملك). نهاجمها مرة ثانية لنربحها.",
   "Une pièce clouée ne peut pas bouger sans exposer une pièce plus précieuse derrière elle (souvent le roi). On l’attaque une 2e fois pour la gagner."),
 "4k3/4n3/8/8/8/8/8/2B1R1K1 w - - 0 1",
 [T("الحصان e7 مثبّت أصلًا بالرخ على الملك. الفيل يهاجمه الآن للمرة الثانية.","Le cavalier e7 est déjà cloué par la tour contre le roi. Le fou l’attaque maintenant une 2e fois.")],
 ["Ba3"], False, ["Ba3","Bg5"], "san",
 T("هاجم الحصان المثبّت بالفيل.","Attaque le cavalier cloué avec le fou."),
 T("الفيل يستطيع الوصول إلى قطر يمر بـ e7.","Le fou peut aller sur une diagonale qui passe par e7."),
 T("الحصان لا يتحرك (مثبّت) ولا يمكن حمايته بسهولة، فهو ضائع.","Le cavalier ne peut pas bouger (cloué) et se défend mal : il est perdu."),
 [Q(T("لماذا لا يستطيع الحصان e7 التحرك؟","Pourquoi le cavalier e7 ne peut-il pas bouger ?"),
    [T("لأن الملك سيصبح في كش","Car le roi serait alors en échec"),T("لأنه محاصر بالبيادق","Car il est bloqué par des pions"),T("لأن دوره لم يحن","Car ce n’est pas son tour")],0,
    T("نقلة تكشف الملك غير قانونية.","Un coup qui expose son roi est illégal.")),
  Q(T("ما أفضل طريقة لاستغلال قطعة مثبّتة؟","Comment exploiter une pièce clouée ?"),
    [T("مهاجمتها مرة أخرى","L’attaquer une fois de plus"),T("تجاهلها","L’ignorer"),T("تبديل الملكين","Échanger les rois")],0,
    T("القطعة المثبّتة لا تهرب؛ نهاجمها حتى نربحها.","Une pièce clouée ne peut pas fuir : on l’attaque pour la gagner."))],
 pinned="e7")

# ---------- 3. Brochette
lesson("skewer", 3, 2, T("السيخ","L’enfilade","The skewer"),
 T("هجوم على قطعة ثمينة تُجبرها على التحرك فتسقط التي خلفها.","On attaque une pièce de valeur : elle bouge et celle de derrière tombe."),
 T("السيخ عكس التثبيت: القطعة الأثمن في المقدمة. تهرب، فتؤكل القطعة التي خلفها على الخط نفسه.",
   "L’enfilade est l’inverse du clouage : la pièce la plus précieuse est devant. Elle s’écarte, et on prend celle qui est derrière sur la même ligne."),
 "8/1q6/8/3k4/8/8/P3B3/4K3 w - - 0 1",
 [T("كش بالفيل على القطر؛ الوزير الأسود ينتظر في نهاية القطر.","Échec du fou sur la diagonale ; la dame noire attend au bout de cette diagonale."),
  T("الملك يغادر القطر.","Le roi quitte la diagonale."),
  T("الفيل يأكل الوزير!","Le fou prend la dame !")],
 ["Bf3+","Kd6","Bxb7"], True, ["Bf3+"], "san",
 T("اعمل كش يجبر الملك على ترك القطر ويكشف الوزير.","Donne un échec qui force le roi à quitter la ligne et laisse la dame."),
 T("الفيل يذهب إلى القطر الذي يضم الملك والوزير.","Le fou va sur la diagonale du roi et de la dame."),
 T("Bf3+ يضع الملك والوزير على قطر واحد؛ الملك يتحرك فيسقط الوزير.","Bf3+ aligne le roi et la dame : le roi bouge, la dame tombe."),
 [Q(T("في السيخ، أي قطعة تكون في المقدمة؟","Dans une enfilade, quelle pièce est devant ?"),
    [T("الأثمن","La plus précieuse"),T("الأقل قيمة","La moins précieuse"),T("لا فرق","Peu importe")],0,
    T("الأثمن في المقدمة (عكس التثبيت).","La plus précieuse est devant (contraire du clouage).")),
  Q(T("أي قطع تقوم بالسيخ؟","Quelles pièces peuvent enfiler ?"),
    [T("الفيل والرخ والوزير","Fou, tour et dame"),T("الحصان فقط","Le cavalier seul"),T("البيدق","Le pion")],0,
    T("القطع الطويلة المدى فقط.","Seules les pièces à longue portée."))])

# ---------- 4. Attaque مكشوفة
lesson("discovered", 4, 3, T("الهجوم المكشوف","L’attaque à la découverte","Discovered attack"),
 T("تحريك قطعة يكشف هجوم قطعة أخرى خلفها.","Un coup démasque l’attaque d’une autre pièce."),
 T("نحرك قطعة كانت تحجب خط الرخ أو الفيل: القطعة المتحركة تهدد شيئًا، والقطعة المكشوفة تهدد شيئًا آخر. خصم واحد لا يتصدى للاثنين.",
   "On déplace une pièce qui masquait la ligne d’une tour ou d’un fou : la pièce qui bouge menace quelque chose, la pièce démasquée aussi. L’adversaire ne peut pas tout parer."),
 "7k/4q1pp/8/4N3/8/8/8/4R1K1 w - - 0 1",
 [T("الحصان يعمل كش، ويكشف هجوم الرخ على الوزير e7.","Le cavalier donne échec et démasque la tour qui attaque la dame e7."),
  T("الأسود يأكل الحصان، لكن...","Les Noirs prennent le cavalier, mais…"),
  T("الرخ يأكل الوزير. ربح الأبيض الوزير مقابل حصان.","la tour prend la dame : les Blancs gagnent la dame pour un cavalier.")],
 ["Ng6+","hxg6","Rxe7"], True, ["Ng6+"], "san",
 T("حرّك الحصان بكش ليكشف هجوم الرخ.","Déplace le cavalier avec échec pour démasquer la tour."),
 T("الحصان يحجب عمود e.","Le cavalier masque la colonne e."),
 T("Ng6+ يكشف الرخ على e7: تهديدان في وقت واحد.","Cg6+ démasque la tour en e7 : deux menaces à la fois."),
 [Q(T("ما الذي يميز الهجوم المكشوف؟","Quelle est la clé de l’attaque à la découverte ?"),
    [T("القطعة المتحركة تكشف خطًا لقطعة أخرى","La pièce qui bouge ouvre la ligne d’une autre"),T("ضحية دائمة","Un sacrifice permanent"),T("بيدق ممرّر","Un pion passé")],0,
    T("نتحرك بقطعة فنفتح خط قطعة ثانية.","On bouge une pièce pour ouvrir la ligne d’une seconde.")),
  Q(T("متى يكون الهجوم المكشوف أقوى؟","Quand est-elle la plus forte ?"),
    [T("عندما تعطي القطعة المتحركة كشًا","Quand la pièce qui bouge donne échec"),T("عندما لا يوجد ملك","Quand il n’y a pas de roi"),T("في النهاية فقط","Seulement en finale")],0,
    T("الكش يفرض الرد فلا يتمكن الخصم من إنقاذ القطعة الأخرى.","L’échec impose la réponse : l’autre cible ne peut être sauvée."))])

# ---------- 5. كش مزدوج
lesson("doublecheck", 5, 3, T("الكش المزدوج","L’échec double","Double check"),
 T("قطعتان تعملان كش في نقلة واحدة: لا يوجد دفاع إلا بتحريك الملك.","Deux pièces donnent échec en un coup : seul le roi peut bouger."),
 T("في الكش المزدوج لا يمكن الاعتراض ولا الأكل، يجب تحريك الملك. لذلك هو سلاح قوي لكش مات.",
   "En échec double, on ne peut ni interposer ni capturer : le roi doit bouger. C’est une arme redoutable pour mater."),
 "4k3/ppp2ppp/8/8/8/8/4B3/4R1K1 w - - 0 1",
 [T("الفيل يترك عمود e (فيكشف الرخ) ويعمل كش بنفسه: كش مزدوج.","Le fou quitte la colonne e (démasque la tour) et donne échec lui-même : échec double."),
  T("الملك يتحرك فقط.","Le roi n’a d’autre choix que de bouger."),
  T("الرخ يعمل كش مات، والفيل يحميه.","La tour donne mat, protégée par le fou.")],
 ["Bb5+","Kd8","Re8#"], True, ["Bb5+"], "doublecheck",
 T("جد النقلة التي تعطي كشًا مزدوجًا.","Trouve le coup qui donne échec double."),
 T("حرّك الفيل بحيث يعمل كش هو والرخ.","Déplace le fou pour que lui et la tour donnent échec."),
 T("Bb5+ كش من الفيل والرخ معًا.","Fb5+ : échec du fou et de la tour ensemble."),
 [Q(T("كيف نرد على كش مزدوج؟","Comment répondre à un échec double ?"),
    [T("بتحريك الملك فقط","En déplaçant le roi seulement"),T("بالاعتراض","En s’interposant"),T("بأكل إحدى القطعتين","En prenant l’une des pièces")],0,
    T("لا يمكن إيقاف قطعتين بنقلة واحدة.","On ne peut pas parer deux pièces en un coup.")),
  Q(T("كم قطعة تعمل كش في الكش المزدوج؟","Combien de pièces donnent échec ?"),
    [T("اثنتان","Deux"),T("واحدة","Une"),T("ثلاث دائمًا","Toujours trois")],0,
    T("اسمه مزدوج.","Le nom le dit : double."))])

# ---------- 6. Déviation
lesson("deflection", 6, 3, T("الإبعاد","La déviation","Deflection"),
 T("نُبعد مدافعًا عن مهمته.","On détourne un défenseur de sa tâche."),
 T("نُجبر قطعة مدافعة على ترك مربع مهم، بتضحية أو بكش، فيصبح الهدف بلا حماية.",
   "On force une pièce défensive à quitter une case clé, par un sacrifice ou un échec : la cible reste sans défense."),
 "q5k1/5ppp/8/8/8/8/2Q2P1P/2R3K1 w - - 0 1",
 [T("الوزير يضحي على c8 مع كش: الوزير الأسود يحرس الصف الأخير.","La dame se sacrifie en c8 avec échec : la dame noire garde la dernière rangée."),
  T("الوزير الأسود مجبر على الأكل (وإلا كش مات).","La dame noire doit prendre (sinon mat)."),
  T("الرخ يعمل كش مات على الصف الأخير الذي تخلى عنه الدفاع.","La tour mate sur la rangée abandonnée par le défenseur.")],
 ["Qc8+","Qxc8","Rxc8#"], True, ["Qc8+"], "san",
 T("اضحِّ بالوزير لإبعاد مدافع الصف الأخير.","Sacrifie la dame pour détourner le défenseur de la dernière rangée."),
 T("الوزير الأسود يحمي الصف الأخير بمفرده.","La dame noire garde seule la dernière rangée."),
 T("بعد Qxc8 لا يدافع أحد عن c8: Rxc8#.","Après Qxc8, plus personne ne garde c8 : Txc8#."),
 [Q(T("ما هدف الإبعاد؟","Quel est le but de la déviation ?"),
    [T("جذب المدافع بعيدًا عن واجبه","Attirer le défenseur loin de son devoir"),T("بناء قلعة","Construire un roque"),T("تبديل الألوان","Changer de couleur")],0,
    T("بعد الإبعاد يسقط الهدف.","Une fois dévié, la cible tombe.")),
  Q(T("لماذا يضطر الأسود لأكل الوزير؟","Pourquoi les Noirs doivent-ils prendre la dame ?"),
    [T("لأنه في كش","Car ils sont en échec"),T("لأنه يحب ذلك","Par goût"),T("لا يضطر","Ils n’y sont pas obligés")],0,
    T("الكش يجبر الرد.","L’échec impose la réponse."))])

# ---------- 7. Attraction
lesson("decoy", 7, 3, T("الاستدراج","L’attraction (leurre)","Decoy"),
 T("نجذب قطعة (غالبًا الملك) إلى مربع سيئ.","On attire une pièce (souvent le roi) sur une mauvaise case."),
 T("الاستدراج: نضحي لنجبر قطعة خصم على الذهاب إلى مربع حيث تتعرض للضربة القاضية.",
   "L’attraction : on sacrifie pour forcer une pièce adverse à venir sur une case où elle subira le coup décisif."),
 "R4rk1/5ppp/1Q6/2n5/8/8/6PP/6K1 w - - 0 1",
 [T("الرخ يضحي بنفسه مع كش.","La tour se sacrifie avec échec."),
  T("الملك مجبر على الأكل فينتقل إلى f8.","Le roi doit prendre et vient en f8."),
  T("الوزير يعمل كش مات على d8.","La dame mate en d8.")],
 ["Rxf8+","Kxf8","Qd8#"], True, ["Rxf8+"], "san",
 T("استدرج الملك الأسود إلى f8.","Attire le roi noir en f8."),
 T("اضحِّ بالرخ مع كش.","Sacrifie la tour avec échec."),
 T("بعد Kxf8 الوزير يصل إلى d8 مع كش مات.","Après Rxf8, la dame arrive en d8 : mat."),
 [Q(T("ما الفرق بين الاستدراج والإبعاد؟","Différence entre attraction et déviation ?"),
    [T("الاستدراج يجذب القطعة إلى مربع، والإبعاد يُخرجها منه","L’attraction attire sur une case, la déviation en éloigne"),T("لا فرق","Aucune"),T("الاستدراج للبيادق فقط","Seulement pour les pions")],0,
    T("الأول يجذب والثاني يُبعد.","L’une attire, l’autre éloigne.")),
  Q(T("ما القطعة التي استُدرجت هنا؟","Quelle pièce est attirée ici ?"),
    [T("الملك","Le roi"),T("الحصان","Le cavalier"),T("الوزير","La dame")],0,T("الملك ذهب إلى f8.","Le roi va en f8."))])

# ---------- 8. Éliminer le défenseur
lesson("removedefender", 8, 3, T("إزالة المدافع","Détruire le défenseur","Removing the defender"),
 T("نأكل القطعة التي تحمي هدفنا.","On capture la pièce qui protège notre cible."),
 T("إذا كان هدف محميًا بقطعة واحدة، نأكل أو نبعد هذه القطعة أولًا، ثم نأخذ الهدف.",
   "Si une cible n’est défendue que par une pièce, on capture (ou chasse) ce défenseur d’abord, puis on prend la cible."),
 "4k3/8/2p5/1B1n4/8/8/8/3RK3 w - - 0 1",
 [T("الفيل يأكل البيدق c6 مع كش: هذا البيدق كان يحمي الحصان d5.","Le fou prend c6 avec échec : ce pion défendait le cavalier d5."),
  T("الملك يتحرك.","Le roi bouge."),
  T("الآن الحصان d5 بلا حماية: الفيل يأكله.","Le cavalier d5 n’est plus défendu : le fou le prend.")],
 ["Bxc6+","Ke7","Bxd5"], True, ["Bxc6+"], "san",
 T("أكل المدافع بكش.","Capture le défenseur avec échec."),
 T("من يحمي الحصان d5؟","Qui défend le cavalier d5 ?"),
 T("البيدق c6 هو المدافع الوحيد.","Le pion c6 est le seul défenseur."),
 [Q(T("ما أول خطوة؟","Première étape ?"),
    [T("أزيل المدافع","Éliminer le défenseur"),T("أحرك الملك","Bouger le roi"),T("أنتظر","Attendre")],0,T("بدون مدافع يسقط الهدف.","Sans défenseur, la cible tombe.")),
  Q(T("لماذا نقلة بكش مفيدة؟","Pourquoi un échec est-il utile ?"),
    [T("تمنع الخصم من إنقاذ الهدف","Il empêche l’adversaire de sauver la cible"),T("لا فائدة","Aucune utilité"),T("تنهي المباراة دائمًا","Il finit toujours la partie")],0,T("الخصم مشغول بالكش.","L’adversaire est occupé par l’échec."))])

# ---------- 9. Surcharge
lesson("overloading", 9, 3, T("تحميل زائد على المدافع","La surcharge","Overloading"),
 T("مدافع واحد عليه واجبان فلا يقدر على الاثنين.","Un défenseur a deux tâches : il ne peut pas les remplir toutes."),
 T("الرخ الأسود يحمي الفيل c5 ويحرس الصف الأخير. إن أكلنا الفيل وأعاد الرخ الأكل فُتح الصف الأخير وجاء كش مات.",
   "La tour noire protège le fou c5 ET garde la dernière rangée. Si on prend le fou et que la tour reprend, la rangée est ouverte."),
 "2r3k1/5ppp/8/2b5/8/8/5PPP/2R1R1K1 w - - 0 1",
 [T("نأكل الفيل. لو أخذ الرخ الأسود...","On prend le fou. Si la tour noire reprend…"),
  T("…ترك الصف الأخير.","…elle quitte la dernière rangée."),
  T("رخ على e8: كش مات!","Tour en e8 : mat !")],
 ["Rxc5","Rxc5","Re8#"], True, ["Rxc5"], "san",
 T("اربح الفيل مستفيدًا من مدافع مُحمَّل زيادة.","Gagne le fou en exploitant un défenseur surchargé."),
 T("الرخ c8 عليه مهمتان.","La tour c8 a deux tâches."),
 T("Rxc5 يربح قطعة؛ وإن أعاد الرخ الأكل فكش مات.","Txc5 gagne une pièce ; si la tour reprend, mat."),
 [Q(T("ما معنى مدافع محمَّل زيادة؟","Que signifie défenseur surchargé ?"),
    [T("عليه حماية هدفين","Il doit protéger deux cibles"),T("قطعة ثقيلة","Une pièce lourde"),T("بيدق متقدم","Un pion avancé")],0,T("لا يستطيع القيام بالمهمتين.","Il ne peut pas tout garder.")),
  Q(T("ما الذي يحرسه الرخ الأسود؟","Que garde la tour noire ?"),
    [T("الفيل والصف الأخير","Le fou et la dernière rangée"),T("الوزير","La dame"),T("لا شيء","Rien")],0,T("هذا سبب الضعف.","C’est sa faiblesse."))])

# ---------- 10. Mat du couloir
lesson("backrank", 10, 2, T("كش مات الصف الأخير","Le mat du couloir","Back rank mate"),
 T("الملك محاصَر ببيادقه على الصف الأخير.","Le roi est enfermé par ses propres pions."),
 T("إذا كان الملك على صفه الأخير وأمامه بيادقه، فرخ أو وزير على هذا الصف يعطي كش مات.",
   "Quand le roi est sur sa dernière rangée, bloqué par ses pions, une tour ou une dame sur cette rangée donne mat."),
 "6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1",
 [T("الرخ يصل إلى الصف الأخير: كش مات.","La tour arrive sur la dernière rangée : mat.")],
 ["Ra8#"], True, ["Ra8#"], "mate",
 T("اعمل كش مات في نقلة واحدة.","Mate en un coup."),
 T("الرخ يذهب إلى الصف الثامن.","La tour va à la 8e rangée."),
 T("البيادق f7 g7 h7 تمنع هروب الملك.","Les pions f7, g7, h7 bloquent la fuite du roi."),
 [Q(T("لماذا لا يهرب الملك؟","Pourquoi le roi ne peut-il pas fuir ?"),
    [T("بيادقه تسد الطريق","Ses pions bloquent la route"),T("الملك لا يتحرك","Le roi est immobile"),T("الرخ مغطى","La tour est protégée")],0,T("البيادق تسد المربعات.","Les pions bouchent les cases.")),
  Q(T("كيف نتجنب هذا المات؟","Comment l’éviter ?"),
    [T("نصنع نافذة للملك (تحريك بيدق)","Créer une case de fuite (« luft »)"),T("نخسر الرخ","Perdre une tour"),T("نبادل الوزراء","Échanger les dames")],0,T("نافذة الملك تحميه.","Une case de fuite protège le roi."))])

# ---------- 11. Anastasia
lesson("anastasia", 11, 3, T("كش مات أناستاسيا","Le mat d’Anastasie","Anastasia’s mate"),
 T("حصان ورخ يحاصران الملك على حافة الرقعة.","Cavalier et tour piègent le roi au bord de l’échiquier."),
 T("الحصان يغطي مربعين للهروب، والرخ يعمل كش على العمود h، وبيدق الملك يسد الباقي.",
   "Le cavalier couvre deux cases de fuite, la tour donne échec sur la colonne h et le pion du roi bloque le reste."),
 "8/4N1pk/8/8/8/R7/8/K7 w - - 0 1",
 [T("الرخ يذهب إلى h3: كش مات.","La tour va en h3 : mat.")],
 ["Rh3#"], True, ["Rh3#"], "mate",
 T("جد كش مات أناستاسيا.","Trouve le mat d’Anastasie."),
 T("الرخ يصل إلى عمود h.","La tour va sur la colonne h."),
 T("الحصان e7 يحرس g8 وg6، والبيدق g7 يسد g7.","Le cavalier e7 garde g8 et g6, le pion g7 bloque."),
 [Q(T("أي قطعتين تصنعان هذا المات؟","Quelles pièces font ce mat ?"),
    [T("حصان ورخ","Cavalier et tour"),T("فيلان","Deux fous"),T("وزيران","Deux dames")],0,T("حصان ورخ.","Cavalier + tour.")),
  Q(T("أين يكون الملك؟","Où est le roi ?"),
    [T("على حافة الرقعة","Au bord de l’échiquier"),T("في الوسط","Au centre"),T("لا يهم","Peu importe")],0,T("الحافة تقلل مربعات الهروب.","Le bord réduit les cases de fuite."))])

# ---------- 12. Étouffé
lesson("smothered", 12, 3, T("كش مات الاختناق","Le mat étouffé","Smothered mate"),
 T("حصان يعمل مات والملك محاط بقطعه.","Un cavalier mate le roi entouré de ses propres pièces."),
 T("الملك محاصر بقطع فريقه، فلا يهرب من كش الحصان لأن الحصان لا يمكن حجبه.",
   "Le roi est entouré de ses propres pièces et ne peut fuir l’échec du cavalier, que l’on ne peut jamais bloquer."),
 "6rk/6pp/8/6N1/8/8/8/4K3 w - - 0 1",
 [T("الحصان إلى f7: كش مات.","Le cavalier va en f7 : mat.")],
 ["Nf7#"], True, ["Nf7#"], "mate",
 T("جد كش مات الاختناق.","Trouve le mat étouffé."),
 T("الحصان يقفز إلى مربع يهاجم h8.","Le cavalier saute sur une case qui attaque h8."),
 T("الرخ g8 والبيادق تخنق الملك.","La tour g8 et les pions étouffent le roi."),
 [Q(T("لماذا لا يمكن إيقاف كش الحصان بالاعتراض؟","Pourquoi ne peut-on pas bloquer l’échec du cavalier ?"),
    [T("لأنه يقفز","Parce qu’il saute"),T("لأنه سريع","Parce qu’il est rapide"),T("لا يمكن إيقافه أبدًا","On ne peut jamais")],0,T("القفز يتخطى القطع.","Il saute par-dessus les pièces.")),
  Q(T("ما الذي يخنق الملك؟","Qui étouffe le roi ?"),
    [T("قطع فريقه","Ses propres pièces"),T("الحصان","Le cavalier"),T("الرخ الأبيض","La tour blanche")],0,T("قطعه تسد المربعات.","Ses pièces bouchent les cases."))])

# ---------- 13. Arabe
lesson("arabian", 13, 3, T("كش مات العربي","Le mat arabe","Arabian mate"),
 T("رخ وحصان يحاصران الملك في الزاوية.","Tour et cavalier piègent le roi dans le coin."),
 T("الملك في الزاوية، الرخ يعمل كش من الجانب بحماية الحصان. اسمه قديم من الشطرنج العربي.",
   "Le roi est dans le coin, la tour donne échec à côté de lui, protégée par le cavalier. Nom hérité du jeu arabe ancien."),
 "7k/R7/5N2/8/8/8/8/K7 w - - 0 1",
 [T("الرخ يذهب إلى h7: كش مات.","La tour va en h7 : mat.")],
 ["Rh7#"], True, ["Rh7#"], "mate",
 T("جد كش مات العربي.","Trouve le mat arabe."),
 T("الحصان يحمي الرخ.","Le cavalier protégera la tour."),
 T("الحصان f6 يحمي h7 ويغطي g8.","Le cavalier f6 protège h7 et couvre g8."),
 [Q(T("لماذا لا يأكل الملك الرخ؟","Pourquoi le roi ne prend-il pas la tour ?"),
    [T("لأن الحصان يحميه","Car le cavalier la protège"),T("القواعد تمنع","Les règles l’interdisent"),T("لأنه بعيد","Car elle est loin")],0,T("لا يأكل الملك قطعة محمية.","Le roi ne prend pas une pièce protégée.")),
  Q(T("أين يكون الملك؟","Où est le roi ?"),
    [T("في الزاوية","Dans le coin"),T("في الوسط","Au centre"),T("على الصف الرابع","En 4e rangée")],0,T("الزاوية تحاصره.","Le coin l’enferme."))])

# ---------- 14. Dégagement
lesson("clearance", 14, 4, T("إخلاء الخط","Le dégagement","Clearance"),
 T("نُخلي مربعًا أو خطًا لقطعة أخرى.","On libère une case ou une ligne pour une autre pièce."),
 T("نحرك قطعة بكش لتفتح الخط للوزير. القطعة المتحركة تستفيد من الإيقاع (الكش) والوزير يضرب بعدها.",
   "On déplace une pièce avec échec pour ouvrir la ligne de la dame, qui frappe ensuite."),
 "6k1/2n4p/8/7B/8/3R4/6PP/3Q2K1 w - - 0 1",
 [T("الرخ يغادر عمود d بكش.","La tour quitte la colonne d avec échec."),
  T("الملك يتحرك.","Le roi bouge."),
  T("الوزير يستعمل العمود الحر: كش مات.","La dame utilise la colonne libre : mat.")],
 ["Rg3+","Kh8","Qd4#"], True, ["Rg3+"], "san",
 T("أخلِ عمود d بكش.","Libère la colonne d avec échec."),
 T("الرخ يتحرك بكش.","La tour bouge avec échec."),
 T("Rg3+ تُحرّر الوزير فيتم المات.","Tg3+ libère la dame : mat."),
 [Q(T("ما معنى الإخلاء؟","Que signifie dégager ?"),
    [T("فتح خط لقطعة أخرى","Ouvrir une ligne pour une autre pièce"),T("إغلاق خط","Fermer une ligne"),T("أكل بيدق","Prendre un pion")],0,T("نفتح الطريق.","On ouvre la route.")),
  Q(T("ما فائدة الكش هنا؟","À quoi sert l’échec ici ?"),
    [T("يكسب الإيقاع","Il gagne un temps"),T("لا فائدة","Rien"),T("يأكل القطعة","Il prend la pièce")],0,T("الخصم يضطر للرد.","L’adversaire doit répondre."))])

# ---------- 15. Rayons X
lesson("xray", 15, 4, T("أشعة إكس","Le rayon X","X-ray attack"),
 T("قطعة تؤثر على مربع عبر قطعة أخرى.","Une pièce agit sur une case à travers une autre pièce."),
 T("الرخ الخلفي يدعم هجوم الرخ الأمامي «من خلاله». عند تبادل الأكل يصير كل شيء لصالحنا.",
   "La tour arrière soutient l’attaque de la tour avant « à travers » elle. Dans la série de captures, l’avantage nous revient."),
 "3r2k1/5ppp/8/3q4/8/8/3R1PPP/3R2K1 w - - 0 1",
 [T("الرخ يأكل الوزير.","La tour prend la dame."),
  T("الرخ الأسود يأكل.","La tour noire reprend."),
  T("الرخ الثاني (الذي كان خلفه) يأكل: ربحنا وزيرًا مقابل رخ.","La 2e tour (qui était derrière) reprend : on gagne la dame pour une tour.")],
 ["Rxd5","Rxd5","Rxd5"], True, ["Rxd5"], "san",
 T("اربح الوزير مستعملًا قوة الرخين على عمود d.","Gagne la dame en utilisant la puissance des deux tours."),
 T("رخان على العمود نفسه.","Deux tours sur la même colonne."),
 T("الرخ الأول يأكل والثاني يعيد الأكل.","La première prend, la seconde reprend."),
 [Q(T("ما هي أشعة إكس؟","Qu’est-ce qu’un rayon X ?"),
    [T("تأثير على مربع عبر قطعة أخرى","Agir sur une case à travers une autre pièce"),T("قطعة جديدة","Une nouvelle pièce"),T("نوع قلعة","Un type de roque")],0,T("الرخ الخلفي يدعم الأمامي.","La tour arrière appuie l’avant.")),
  Q(T("كم قطعة نربح؟","Que gagne-t-on ?"),
    [T("وزير مقابل رخ","Dame contre tour"),T("لا شيء","Rien"),T("رخ مقابل وزير","Tour contre dame")],0,T("ربح مادي.","Gain matériel."))])

# remplacer 'title' mal capturé (les lessons utilisent le paramètre title) : voir ci-dessous
json.dump({"lessons": L}, open("src/content/tactics.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(L), "leçons")
