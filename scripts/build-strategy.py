# -*- coding: utf-8 -*-
"""Génère src/content/strategy.json (stratégie + milieu de partie).
Les propriétés structurelles (pion isolé, colonne ouverte, avant-poste…) sont recalculées
par vitest à partir de la position : une réponse fausse fait échouer les tests."""
import json
def T(ar, fr, en=None):
    d = {"ar": ar, "fr": fr}
    if en: d["en"] = en
    return d
def Q(q, opts, correct, why): return {"q": q, "options": opts, "correct": correct, "why": why}
L = []
def add(topic, id, order, level, title, summary, steps, exercises, quiz):
    L.append({"id": id, "topic": topic, "level": level, "order": order, "title": title, "summary": summary,
              "steps": steps, "exercises": exercises, "quiz": quiz})
def S(fen, text, **kw):
    d = {"fen": fen, "text": text}; d.update(kw); return d
def tap(fen, answers, prompt, hint, why, check=None):
    d = {"type": "tap", "fen": fen, "answers": answers, "prompt": prompt, "hint": hint, "why": why}
    if check: d["check"] = check
    return d
def mv(fen, accept, prompt, hint, why, goal="san"):
    d = {"type": "move", "fen": fen, "goal": goal, "prompt": prompt, "hint": hint, "why": why}
    if goal == "san": d["accept"] = accept
    return d
def files(fs): return [f + str(r) for f in fs for r in range(1, 9)]

# 1 centre
CF = "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2"
add("strategy", "str-center", 1, 1, T("السيطرة على المركز","Le contrôle du centre"),
 T("المربعات d4 وe4 وd5 وe5 هي الأهم.","Les cases d4, e4, d5, e5 sont les plus importantes."),
 [S(CF, T("المربعات المركزية الأربعة d4 وe4 وd5 وe5 هي قلب الرقعة. القطع في المركز تغطي مربعات أكثر.","Les quatre cases centrales d4, e4, d5, e5 sont le cœur de l’échiquier. Une pièce centrale contrôle plus de cases."), marks=["d4","e4","d5","e5"])],
 [tap(CF, ["d4","e4","d5","e5"], T("المس مربعًا من المربعات المركزية الأربعة.","Touche l’une des quatre cases centrales."), T("الأعمدة d وe، الصفان 4 و5.","Colonnes d et e, rangées 4 et 5."), T("هذه المربعات الأربعة هي المركز.","Ces quatre cases forment le centre."), "center"),
  mv(CF, ["d4","Nf3","Nc3"], T("العب نقلة تقاتل بها على المركز.","Joue un coup qui lutte pour le centre."), T("بيدق d أو حصان يهاجم e5/d4.","Le pion d, ou un cavalier qui surveille le centre."), T("Nf3 وNc3 وd4 تضغط على المركز.","Cf3, Cc3 et d4 agissent sur le centre."))],
 [Q(T("لماذا المركز مهم؟","Pourquoi le centre est-il important ?"),[T("القطع فيه تتحرك نحو كل الجهات","Les pièces y rayonnent vers tous les secteurs"),T("لأن الملك يعيش هناك","Le roi y vit"),T("لا أهمية له","Aucune importance")],0,T("القطع المركزية أقوى.","Les pièces centrales sont plus actives.")),
  Q(T("أي مربع مركزي؟","Quelle case est centrale ?"),[T("e4","e4"),T("a1","a1"),T("h8","h8")],0,T("e4 من الأربعة.","e4 est l’une des quatre."))])

# 2 développement
DV = "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3"
add("strategy", "str-development", 2, 1, T("تطوير القطع","Le développement"),
 T("أخرج الحصانين والفيلين بسرعة.","Sortez vite cavaliers et fous."),
 [S(DV, T("طوّر القطع الصغيرة (الأحصنة والأفيلة) أولًا، ولا تحرك القطعة نفسها مرتين في الافتتاحية دون سبب.","Développez d’abord les pièces mineures (cavaliers et fous) et ne bougez pas deux fois la même sans raison."))],
 [mv(DV, ["Bc4","Bb5","Nc3"], T("طوّر قطعة صغيرة.","Développe une pièce mineure."), T("الفيل أو الحصان الثاني.","Le fou ou l’autre cavalier."), T("الفيل والحصان الباقيان يخرجان إلى مربعات نشطة.","Fou ou cavalier restant sortent sur de bonnes cases."))],
 [Q(T("ما القطع التي نطوّرها أولًا؟","Quelles pièces développe-t-on d’abord ?"),[T("الأحصنة والأفيلة","Cavaliers et fous"),T("الرخان","Les tours"),T("الملك","Le roi")],0,T("القطع الصغيرة أولًا.","Les pièces mineures d’abord.")),
  Q(T("ماذا نتجنب في الافتتاحية؟","Que faut-il éviter ?"),[T("تحريك القطعة نفسها مرارًا","Bouger la même pièce plusieurs fois"),T("التطوير","Développer"),T("التبييت","Roquer")],0,T("نضيع الوقت.","On perd du temps."))])

# 3 sécurité du roi
KS = "r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 6 5"
add("strategy", "str-kingsafety", 3, 1, T("أمان الملك","La sécurité du roi"),
 T("بيّت مبكرًا لتحمي الملك.","Roquez tôt pour protéger le roi."),
 [S(KS, T("الملك في الوسط معرّض للخطر. التبييت يضعه خلف البيادق ويقرّب الرخ من المعركة.","Le roi au centre est en danger. Le roque le met à l’abri derrière ses pions et amène la tour dans le jeu."))],
 [mv(KS, ["O-O"], T("بيّت لحماية الملك.","Roque pour protéger ton roi."), T("الملك يذهب إلى g1.","Le roi va en g1."), T("O-O يحمي الملك ويفعّل الرخ.","O-O met le roi à l’abri et active la tour."))],
 [Q(T("لماذا نبيّت؟","Pourquoi roquer ?"),[T("لحماية الملك وتفعيل الرخ","Protéger le roi et activer la tour"),T("لأكل البيادق","Pour prendre des pions"),T("لا سبب","Aucune raison")],0,T("سلامة + نشاط.","Sécurité + activité.")),
  Q(T("أين يكون الملك بعد التبييت القصير؟","Où est le roi après le petit roque ?"),[T("g1 / g8","g1 / g8"),T("e4","e4"),T("a1","a1")],0,T("على الجناح خلف البيادق.","Sur l’aile, derrière les pions."))])

# 4 colonnes ouvertes
OF = "r4rk1/pp3ppp/8/8/8/8/PP3PPP/R4RK1 w - - 0 1"
add("strategy", "str-openfiles", 4, 2, T("الأعمدة المفتوحة","Les colonnes ouvertes"),
 T("عمود بلا بيادق: طريق سريع للرخ.","Colonne sans pion : autoroute pour la tour."),
 [S(OF, T("العمود المفتوح لا يحتوي بيادق. الرخ هناك يخترق معسكر الخصم. هنا الأعمدة c وd وe مفتوحة.","Une colonne ouverte ne contient aucun pion. La tour y pénètre dans le camp adverse. Ici, les colonnes c, d, e sont ouvertes."), marks=["c1","d1","e1"])],
 [tap(OF, files("cde"), T("المس مربعًا على عمود مفتوح.","Touche une case d’une colonne ouverte."), T("أعمدة بلا بيادق: c وd وe.","Les colonnes sans pions : c, d, e."), T("c وd وe خالية من البيادق.","c, d et e n’ont aucun pion."), "open-file"),
  mv(OF, ["Rac1","Rfc1","Rad1","Rfd1","Rae1","Rfe1"], T("ضع رخًا على عمود مفتوح.","Place une tour sur une colonne ouverte."), T("رخ إلى c أو d أو e.","Tour en c, d ou e."), T("الرخ على عمود مفتوح أنشط.","La tour est plus active sur une colonne ouverte."))],
 [Q(T("ما العمود المفتوح؟","Qu’est-ce qu’une colonne ouverte ?"),[T("بلا بيادق","Sans aucun pion"),T("فيه ملك","Avec le roi"),T("على الحافة","Au bord")],0,T("لا بيادق من اللونين.","Aucun pion des deux camps.")),
  Q(T("أي قطعة تحب الأعمدة المفتوحة؟","Quelle pièce aime les colonnes ouvertes ?"),[T("الرخ","La tour"),T("الحصان","Le cavalier"),T("البيدق","Le pion")],0,T("الرخ قطعة خط.","La tour est une pièce de ligne."))])

# 5 cases faibles
WK = "r1bq1rk1/pp3ppp/2p1p3/8/8/2N2N2/PPP2PPP/R1BQ1RK1 w - - 0 1"
add("strategy", "str-weaksquares", 5, 2, T("المربعات الضعيفة","Les cases faibles"),
 T("مربع لا يستطيع بيدق الخصم حمايته.","Une case qu’aucun pion adverse ne peut plus défendre."),
 [S(WK, T("المربع الضعيف لا يمكن لأي بيدق للخصم أن يهاجمه بعد الآن. هنا الأسود لا بيدق له على العمودين c وe في الصف السابع: المربع d6 ضعيف.","Une case faible ne peut plus être attaquée par un pion adverse. Ici, les Noirs n’ont plus de pion c7 ni e7 : la case d6 est faible."), marks=["d6"])],
 [tap(WK, ["d6"], T("المس المربع الضعيف عند الأسود.","Touche la case faible du camp noir."), T("لا بيدق أسود يستطيع مهاجمة هذا المربع.","Aucun pion noir ne peut l’attaquer."), T("d6: لا بيدق على c7 أو e7.","d6 : plus de pion c7 ni e7."), "weak")],
 [Q(T("لماذا المربع الضعيف مفيد لك؟","Pourquoi une case faible est-elle utile ?"),[T("قطعتك تستقر فيه بأمان من البيادق","Ta pièce s’y installe à l’abri des pions"),T("يربح بيدقًا","Elle gagne un pion"),T("لا فائدة","Inutile")],0,T("البيادق هي التي تطرد القطع.","Ce sont les pions qui chassent les pièces.")),
  Q(T("كيف تصبح المربعات ضعيفة؟","Comment une case devient-elle faible ?"),[T("بتقدم البيادق","Par l’avance des pions"),T("بتحريك الملك","En bougeant le roi"),T("بالتبييت","Par le roque")],0,T("البيدق لا يعود للخلف.","Un pion ne recule jamais."))])

# 6 structure de pions
PS = "4k3/8/8/8/3P4/4P3/5P1P/6K1 w - - 0 1"
add("strategy", "str-pawnstructure", 6, 2, T("بنية البيادق","La structure de pions"),
 T("البيادق لا تعود للخلف؛ مواقعها هي أساس الخطة.","Les pions ne reculent pas : leur placement fonde le plan."),
 [S(PS, T("البيدق المحمي ببيدق آخر قوي. السلسلة d4–e3–f2: القاعدة f2 هي نقطة الضعف المستهدفة عادةً.","Un pion protégé par un pion est solide. Dans la chaîne d4–e3–f2, la base f2 est la cible habituelle."), arrows=["e3d4","f2e3"])],
 [tap(PS, ["d4","e3"], T("المس البيادق التي يحميها بيدق آخر.","Touche les pions protégés par un autre pion."), T("انظر إلى من يحمي من.","Regarde qui protège qui."), T("d4 يحميه e3، وe3 يحميه f2.","d4 est protégé par e3, e3 par f2."), "pawn-protected")],
 [Q(T("ما سلسلة البيادق؟","Qu’est-ce qu’une chaîne de pions ?"),[T("بيادق تحمي بعضها قطريًا","Des pions qui se protègent en diagonale"),T("بيادق على عمود واحد","Des pions sur la même colonne"),T("بيادق منفردة","Des pions isolés")],0,T("كل بيدق يحمي الذي أمامه.","Chacun protège le suivant.")),
  Q(T("أين تهاجم السلسلة؟","Où attaque-t-on la chaîne ?"),[T("قاعدتها","Sa base"),T("رأسها","Sa tête"),T("لا تهاجم","On ne l’attaque pas")],0,T("القاعدة لا يحميها بيدق.","La base n’est protégée par aucun pion."))])

# 7 isolé
IS = "4k3/pp3ppp/8/8/3P4/8/PP3PPP/6K1 w - - 0 1"
add("strategy", "str-isolated", 7, 2, T("البيدق المعزول","Le pion isolé"),
 T("لا بيدق صديق على العمودين المجاورين.","Aucun pion ami sur les colonnes voisines."),
 [S(IS, T("البيدق المعزول لا يستطيع بيدق آخر حمايته؛ تحتاج القطع لحمايته. المربع أمامه نقطة استقرار للخصم.","Le pion isolé ne peut être protégé par un pion : il faut des pièces. La case devant lui est un bon poste pour l’adversaire."), marks=["d4"])],
 [tap(IS, ["d4"], T("المس البيدق المعزول.","Touche le pion isolé."), T("لا بيادق على c وe.","Pas de pion en c ni en e."), T("d4 بلا جيران على c وe.","d4 n’a pas de voisin en c ou e."), "isolated")],
 [Q(T("ما البيدق المعزول؟","Qu’est-ce qu’un pion isolé ?"),[T("بلا بيدق صديق على الأعمدة المجاورة","Sans pion ami sur les colonnes voisines"),T("بيدق متقدم","Un pion avancé"),T("بيدق محمي","Un pion protégé")],0,T("هذا هو التعريف.","C’est la définition.")),
  Q(T("لماذا هو ضعف؟","Pourquoi est-ce une faiblesse ?"),[T("تحميه القطع فقط","Seules les pièces peuvent le défendre"),T("لا يتحرك","Il ne bouge pas"),T("ليس ضعفًا","Ce n’est pas une faiblesse")],0,T("القطع مقيدة بحمايته.","Les pièces sont attachées à sa défense."))])

# 8 doublé
DB = "4k3/8/8/8/2P5/2P5/PP3PPP/6K1 w - - 0 1"
add("strategy", "str-doubled", 8, 2, T("البيادق المضاعفة","Les pions doublés"),
 T("بيدقان لنفس اللون على عمود واحد.","Deux pions de même couleur sur la même colonne."),
 [S(DB, T("البيادق المضاعفة تعيق بعضها ولا تحمي بعضها. غالبًا ضعف، وأحيانًا تُعوّض بعمود مفتوح.","Les pions doublés se gênent et ne se protègent pas. Souvent une faiblesse, parfois compensée par une colonne ouverte."), marks=["c3","c4"])],
 [tap(DB, ["c3","c4"], T("المس البيدقين المضاعفين.","Touche les deux pions doublés."), T("بيدقان على عمود واحد.","Deux pions sur la même colonne."), T("c3 وc4 على عمود c.","c3 et c4 sont sur la colonne c."), "doubled")],
 [Q(T("ما البيادق المضاعفة؟","Que sont des pions doublés ?"),[T("بيدقان على عمود واحد","Deux pions sur une colonne"),T("بيدقان متجاوران","Deux pions côte à côte"),T("بيدقان في الزاوية","Deux pions dans un coin")],0,T("عمود واحد.","Une seule colonne.")),
  Q(T("ما سلبياتها؟","Leur défaut ?"),[T("لا تحمي بعضها","Elles ne se protègent pas"),T("تتحرك بسرعة","Elles avancent vite"),T("لا سلبيات","Aucun")],0,T("بيدق لا يحمي من خلفه.","Un pion ne protège pas celui qui est derrière."))])

# 9 passé
PP = "4k3/pp3ppp/8/3P4/8/8/PP3PPP/6K1 w - - 0 1"
add("strategy", "str-passed", 9, 2, T("البيدق الحر","Le pion passé"),
 T("لا بيدق للخصم أمامه أو على الأعمدة المجاورة.","Aucun pion adverse devant lui ni sur les colonnes voisines."),
 [S(PP, T("البيدق الحر لا يستطيع بيدق للخصم إيقافه، فقط القطع. دفعه نحو التتويج سلاح قوي في النهايات.","Aucun pion adverse ne peut l’arrêter, seules les pièces le peuvent. Le pousser vers la promotion est une arme en finale."), marks=["d5"], arrows=["d5d8"])],
 [tap(PP, ["d5"], T("المس البيدق الحر.","Touche le pion passé."), T("لا بيادق سوداء على c وd وe.","Pas de pion noir en c, d, e."), T("d5 بلا عائق من البيادق.","d5 est libre de tout pion adverse."), "passed")],
 [Q(T("متى يكون البيدق حرًا؟","Quand un pion est-il passé ?"),[T("لا بيدق معادٍ أمامه أو بجانبه","Aucun pion adverse devant ou à côté"),T("عندما يكون محميًا","Quand il est protégé"),T("عندما يكون على الحافة","Au bord")],0,T("هذا هو الشرط.","C’est la condition.")),
  Q(T("ماذا نفعل بالبيدق الحر؟","Que fait-on d’un pion passé ?"),[T("ندفعه وندعمه","On le pousse en le soutenant"),T("نتركه","On l’ignore"),T("نضحي به دائمًا","On le sacrifie toujours")],0,T("يصبح خطيرًا.","Il devient dangereux."))])

# 10 avant-poste
OP = "r3k2r/pp3ppp/3p4/8/2P5/5N2/PP3PPP/R3K2R w KQkq - 0 1"
add("strategy", "str-outposts", 10, 3, T("المراكز المتقدمة","Les avant-postes"),
 T("مربع محمي ببيدقك ولا يطرده بيدق الخصم.","Une case protégée par ton pion et inaccessible aux pions adverses."),
 [S(OP, T("الحصان على d5 هنا: بيدق c4 يحميه، ولا بيدق أسود على c أو e يستطيع طرده. هذا هو الحصان المثالي.","Un cavalier en d5 ici : le pion c4 le protège, et aucun pion noir en c ou e ne peut le chasser. C’est l’idéal."), marks=["d5"], arrows=["c4d5"])],
 [tap(OP, ["d5"], T("المس المربع الذي يصلح كمركز متقدم للأبيض.","Touche la case qui est un avant-poste pour les Blancs."), T("محمي ببيدق c4.","Protégée par le pion c4."), T("d5 محمي بـ c4 ولا يهاجمه بيدق أسود.","d5 est protégée par c4 et inattaquable par un pion noir."), "outpost")],
 [Q(T("ما شروط الموقع المتقدم؟","Conditions d’un avant-poste ?"),[T("محمي ببيدق ولا يطرده بيدق","Protégé par un pion, inchassable par pion"),T("في الزاوية","Dans un coin"),T("قرب الملك","Près du roi")],0,T("حماية + أمان.","Protection + sécurité.")),
  Q(T("أي قطعة تناسب الموقع؟","Quelle pièce y va le mieux ?"),[T("الحصان","Le cavalier"),T("البيدق","Le pion"),T("الملك","Le roi")],0,T("الحصان يحب المركز.","Le cavalier adore ces cases."))])

# 11 coordination
CO = "r3k2r/ppp2ppp/8/8/8/8/PPP2PPP/R3K2R w KQkq - 0 1"
add("strategy", "str-coordination", 11, 3, T("تنسيق القطع","La coordination des pièces"),
 T("القطع تعمل كفريق.","Les pièces jouent en équipe."),
 [S(CO, T("القطع المنسقة تحمي بعضها وتهاجم هدفًا واحدًا. التبييت يوصل الرخين ويحمي الملك في خطوة واحدة.","Des pièces coordonnées se protègent et visent le même objectif. Le roque relie les tours et protège le roi en un coup."))],
 [mv(CO, ["O-O","O-O-O"], T("العب نقلة تربط الرخين وتؤمّن الملك.","Joue un coup qui relie les tours et met le roi à l’abri."), T("التبييت.","Le roque."), T("بعد التبييت يتواصل الرخان.","Après le roque, les tours communiquent."))],
 [Q(T("ما معنى تنسيق القطع؟","Que signifie coordonner ?"),[T("العمل معًا على هدف واحد","Agir ensemble vers un but"),T("تحريك الكل","Tout bouger"),T("أكل كل شيء","Tout prendre")],0,T("فريق واحد.","Une équipe.")),
  Q(T("كيف تربط الرخين؟","Comment relier les tours ?"),[T("بإخلاء الصف الأول (تطوير + تبييت)","Dégager la 1re rangée (développement + roque)"),T("بتبديلهما","En les échangeant"),T("بتحريك الملك للوسط","Roi au centre")],0,T("لا قطع بينهما.","Plus de pièces entre elles."))])

# 12 avantages positionnels
PA = "4k3/pppp1ppp/8/8/8/5N2/PPPP1PPP/4K3 w - - 0 1"
add("strategy", "str-advantages", 12, 3, T("المزايا المركزية","Les avantages positionnels"),
 T("نشاط القطع، المساحة، بنية أفضل وثنائي الأفيلة.","Activité, espace, meilleure structure, paire de fous."),
 [S(PA, T("الميزة الموضعية صغيرة لكنها ثابتة: حصان مركزي، ثنائي الأفيلة، مساحة أكبر، بنية أفضل. تُحوَّل لاحقًا إلى ربح.","Un avantage positionnel est petit mais durable : cavalier centralisé, paire de fous, espace, meilleure structure. On le convertit ensuite."))],
 [mv(PA, ["Nd4"], T("ضع الحصان في مركز الرقعة.","Place le cavalier au centre."), T("المربع d4.","La case d4."), T("الحصان المركزي يغطي 8 مربعات.","Un cavalier central contrôle 8 cases."))],
 [Q(T("ما الميزة الموضعية؟","Qu’est-ce qu’un avantage positionnel ?"),[T("ميزة ثابتة غير مادية","Un atout durable non matériel"),T("ربح وزير","Gagner une dame"),T("كش مات","Un mat")],0,T("لا يتعلق بعدد القطع.","Indépendant du nombre de pièces.")),
  Q(T("أي مثال على ميزة؟","Un exemple d’avantage ?"),[T("ثنائي الأفيلة","La paire de fous"),T("بيدق مضاعف","Un pion doublé"),T("ملك في الوسط","Roi au centre")],0,T("ثنائي الأفيلة قوي.","La paire de fous est forte."))])

# 13 planification / calcul
PL = "6k1/1b3ppp/8/R7/8/2R5/5P2/6K1 w - - 0 1"
add("strategy", "str-planning", 13, 3, T("التخطيط والحساب","Planification et calcul"),
 T("الشيكات أولًا، ثم الأكل، ثم التهديدات.","Échecs d’abord, puis captures, puis menaces."),
 [S(PL, T("قبل كل نقلة: ابحث عن الكشات، ثم الأكلات، ثم التهديدات، وتخيّل رد الخصم. هنا التفكير في الكشات يكشف مات في نقلتين.","Avant chaque coup : cherche les échecs, puis les captures, puis les menaces, et imagine la réponse adverse. Ici, regarder les échecs révèle un mat en deux."), line=["Ra8+","Bxa8","Rc8#"], notes=[T("كش يجبر الرد.","Échec forcé."),T("الفيل مجبر على الأكل.","Le fou doit prendre."),T("كش مات على الصف الأخير.","Mat sur la dernière rangée.")], win=True)],
 [mv(PL, ["Ra8+"], T("ابحث عن الكش الذي يؤدي إلى مات في نقلتين.","Trouve l’échec qui mène au mat en deux."), T("الكشات أولًا: رخ إلى الصف الثامن.","Les échecs d’abord : tour en 8e rangée."), T("Ra8+ Bxa8 Rc8#.","Ta8+ Fxa8 Tc8#."))],
 [Q(T("ما ترتيب البحث؟","Quel ordre de recherche ?"),[T("كش، أكل، تهديد","Échec, capture, menace"),T("عشوائي","Au hasard"),T("نقلة سريعة","Coup rapide")],0,T("الأقوى أولًا.","Les plus forcés d’abord.")),
  Q(T("لماذا نتخيّل رد الخصم؟","Pourquoi imaginer la réponse adverse ?"),[T("لنتجنب المفاجآت","Éviter les mauvaises surprises"),T("لا ضرورة","Inutile"),T("لنضيع الوقت","Perdre du temps")],0,T("الحساب يمنع الأخطاء.","Calculer évite les gaffes."))])

# ---- milieu de partie
MP = "4k3/pp3ppp/8/3p4/8/8/PP3PPP/3R2K1 w - - 0 1"
add("middlegame", "mid-plan", 1, 2, T("ضع خطة","Faire un plan"),
 T("ابحث عن ضعف الخصم وابنِ خطتك عليه.","Cherche la faiblesse adverse et bâtis ton plan dessus."),
 [S(MP, T("خطوات الخطة: 1) ما نقاط ضعف الخصم؟ 2) أين قطعي سيئة؟ 3) كيف أهاجم الضعف؟ هنا البيدق d5 معزول: هو الهدف.","Étapes d’un plan : 1) quelles sont les faiblesses adverses ? 2) mes pièces sont-elles bien placées ? 3) comment attaquer la faiblesse ? Ici le pion d5 est isolé : c’est la cible."), marks=["d5"], arrows=["d1d5"])],
 [tap(MP, ["d5"], T("المس هدف الهجوم: البيدق المعزول للأسود.","Touche la cible : le pion isolé noir."), T("بيدق بلا جيران.","Pion sans voisin."), T("d5 معزول: نهاجمه بالرخ.","d5 est isolé : on l’attaque à la tour."), "isolated")],
 [Q(T("أول سؤال لوضع خطة؟","Première question pour un plan ?"),[T("ما ضعف الخصم؟","Quelle est la faiblesse adverse ?"),T("كم الساعة؟","Quelle heure est-il ?"),T("أين ملكي؟ فقط","Où est mon roi ? seulement")],0,T("نبدأ بالتقييم.","On commence par évaluer.")),
  Q(T("أنسب هدف هنا؟","Meilleure cible ici ?"),[T("البيدق المعزول","Le pion isolé"),T("الملك","Le roi"),T("لا شيء","Rien")],0,T("المعزول ضعيف.","L’isolé est faible."))])

MR = "6k1/pp3p1p/6p1/8/8/8/PP3PPP/3R2K1 w - - 0 1"
add("middlegame", "mid-activity", 2, 3, T("نشاط القطع: الرخ على الصف السابع","L’activité : la tour en 7e rangée"),
 T("الرخ على الصف السابع يهاجم البيادق من الخلف.","Une tour en 7e rangée attaque les pions par derrière."),
 [S(MR, T("الرخ على الصف السابع (الثاني للأسود) يهاجم البيادق ويحصر الملك. يُسمّى «الرخ على السابع» وهو قوي جدًا.","Une tour en 7e rangée attaque les pions et enferme le roi. C’est une position très forte."), arrows=["d1d7"])],
 [mv(MR, ["Rd7"], T("ضع الرخ على الصف السابع.","Place la tour en 7e rangée."), T("عمود d مفتوح.","La colonne d est ouverte."), T("Rd7 يهاجم b7 وf7.","Td7 attaque b7 et f7."))],
 [Q(T("لماذا الصف السابع قوي؟","Pourquoi la 7e rangée est-elle forte ?"),[T("البيادق لم تتحرك وهي ضعيفة","Les pions y sont encore, faibles"),T("لا قطع للخصم","Aucune pièce adverse"),T("بدون سبب","Sans raison")],0,T("أهداف كثيرة.","Nombreuses cibles.")),
  Q(T("ما الشرط لدخول الرخ؟","Condition pour entrer ?"),[T("عمود مفتوح","Une colonne ouverte"),T("وزير مفقود","Perdre la dame"),T("تبييت طويل","Grand roque")],0,T("نحتاج الطريق.","Il faut la voie."))])

MK = "3r2k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1"
add("middlegame", "mid-kingattack", 3, 3, T("الهجوم على الملك","L’attaque du roi"),
 T("نتحكم بالعمود المفتوح ونصل إلى ملك الخصم.","On contrôle la colonne ouverte et on atteint le roi."),
 [S(MK, T("الملك الأسود محاصَر بالبيادق. من يسيطر على العمود المفتوح يصل إلى الصف الأخير.","Le roi noir est enfermé par ses pions. Qui contrôle la colonne ouverte atteint la dernière rangée."), arrows=["d1d8"])],
 [mv(MK, ["Rxd8#"], T("اربح الرخ بكش مات.","Prends la tour : c’est mat."), T("الرخ يأكل على d8.","La tour prend en d8."), T("Rxd8#: الملك محاصر ببيادقه.","Txd8# : le roi est piégé par ses pions."), "mate")],
 [Q(T("ما المفتاح هنا؟","Clé de la position ?"),[T("السيطرة على العمود d","Le contrôle de la colonne d"),T("الدفاع فقط","Se défendre seulement"),T("لا شيء","Rien")],0,T("العمود المفتوح يوصل للملك.","La colonne mène au roi.")),
  Q(T("لماذا لا يهرب الملك؟","Pourquoi le roi ne fuit-il pas ?"),[T("بيادقه تسد المربعات","Ses pions bouchent les cases"),T("لا دور له","Pas son tour"),T("الملك لا يتحرك","Il ne bouge pas")],0,T("المات على الصف الأخير.","Mat du couloir."))])

json.dump({"lessons": L}, open("src/content/strategy.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(L), "leçons")
