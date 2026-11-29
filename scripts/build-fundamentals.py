import json
START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"
def T(ar, fr, en=None):
    d = {"ar": ar, "fr": fr}
    if en: d["en"] = en
    return d
def step(fen, ar, fr, show=None, arrows=None, marks=None, expect=None):
    s = {"fen": fen, "text": T(ar, fr)}
    if show: s["show"] = show
    if arrows: s["arrows"] = arrows
    if marks: s["marks"] = marks
    if expect: s["expect"] = expect
    return s
def mv(fen, ar, fr, accept=None, goal="san", hint=("", ""), why=("", "")):
    e = {"type": "move", "fen": fen, "goal": goal, "prompt": T(ar, fr), "hint": T(*hint), "why": T(*why)}
    if accept: e["accept"] = accept
    return e
def tap(fen, ar, fr, frm=None, answers=None, hint=("", ""), why=("", "")):
    e = {"type": "tap", "fen": fen, "prompt": T(ar, fr), "hint": T(*hint), "why": T(*why)}
    if frm: e["from"] = frm
    if answers: e["answers"] = answers
    return e
def Q(qa, qf, opts, correct, wa, wf):
    return {"q": T(qa, qf), "options": [T(a, f) for a, f in opts], "correct": correct, "why": T(wa, wf)}
def lesson(id, topic, level, order, title, summary, steps, exercises, quiz):
    return {"id": id, "topic": topic, "level": level, "order": order, "title": title, "summary": summary,
            "steps": steps, "exercises": exercises, "quiz": quiz}

L = []
# 1 ---------------------------------------------------------------
L.append(lesson("board", "pieces", 1, 1,
  T("الرقعة والإحداثيات", "L’échiquier et les coordonnées", "The board and coordinates"),
  T("تعرّف على المربعات الـ 64 وأسمائها.", "Découvre les 64 cases et leurs noms."),
  [step(START, "رقعة الشطرنج فيها 64 مربعًا: 8 أعمدة و8 صفوف. الأعمدة لها حروف من a إلى h، والصفوف لها أرقام من 1 إلى 8.",
        "L’échiquier a 64 cases : 8 colonnes et 8 rangées. Les colonnes portent les lettres a à h, les rangées les chiffres 1 à 8."),
   step(START, "اسم المربع = حرف العمود + رقم الصف. هذا المربع الأخضر اسمه e4.",
        "Nom de la case = lettre de la colonne + numéro de la rangée. La case verte s’appelle e4.", marks=["e4"]),
   step(START, "عند بداية اللعبة يكون المربع الفاتح في الزاوية اليمنى للاعب الأبيض. المربع a1 داكن والمربع h1 فاتح.",
        "Au départ, la case claire est dans le coin à droite du joueur blanc. a1 est foncée, h1 est claire.", marks=["a1", "h1"])],
  [tap(START, "المس المربع e4.", "Touche la case e4.", answers=["e4"], hint=("ابحث عن العمود e ثم الصف 4.", "Cherche la colonne e puis la rangée 4."), why=("e = العمود، 4 = الصف.", "e = colonne, 4 = rangée.")),
   tap(START, "المس المربع الذي يقف عليه الملك الأبيض.", "Touche la case du roi blanc.", answers=["e1"], hint=("الملك الأبيض في الصف الأول.", "Le roi blanc est sur la première rangée."), why=("الملك الأبيض يبدأ في e1.", "Le roi blanc commence en e1.")),
   mv(START, "حرّك بيدق الملك من e2 إلى e4.", "Joue le pion du roi de e2 en e4.", accept=["e4"], hint=("البيدق يتقدم مربعين في أول حركة.", "Le pion avance de deux cases au premier coup."), why=("بيدق e2 تقدّم إلى e4.", "Le pion e2 est avancé en e4."))],
  [Q("كم مربعًا في رقعة الشطرنج؟", "Combien de cases a un échiquier ?", [("32", "32"), ("64", "64"), ("81", "81")], 1, "8 × 8 = 64 مربعًا.", "8 × 8 = 64 cases."),
   Q("كيف تسمى الأعمدة؟", "Comment nomme-t-on les colonnes ?", [("بالحروف a–h", "Par les lettres a–h"), ("بالأرقام 1–8", "Par les chiffres 1–8"), ("بالألوان", "Par des couleurs")], 0, "الأعمدة حروف والصفوف أرقام.", "Colonnes = lettres, rangées = chiffres."),
   Q("ما لون المربع a1؟", "De quelle couleur est la case a1 ?", [("فاتح", "Claire"), ("داكن", "Foncée")], 1, "المربع الفاتح يكون على يمين اللاعب الأبيض، لذلك a1 داكن.", "La case claire est à droite des Blancs, donc a1 est foncée.")]))
# 2 ---------------------------------------------------------------
L.append(lesson("placement", "pieces", 1, 2,
  T("وضع القطع في البداية", "Placement initial des pièces", "Starting position"),
  T("أين تقف كل قطعة قبل بدء المباراة؟", "Où se place chaque pièce avant la partie ?"),
  [step(START, "لكل لاعب 16 قطعة. في الصف الأول: قلعة، حصان، فيل، وزير، ملك، فيل، حصان، قلعة. وأمامها 8 بيادق.",
        "Chaque joueur a 16 pièces. Sur la première rangée : tour, cavalier, fou, dame, roi, fou, cavalier, tour. Devant elles : 8 pions."),
   step(START, "الوزير يقف على مربع من لونه: الوزير الأبيض على d1 (فاتح) والوزير الأسود على d8 (داكن). الملك بجانبه على e1 و e8.",
        "La dame se place sur sa couleur : dame blanche en d1 (case claire), dame noire en d8 (case foncée). Le roi est à côté, en e1 et e8.", marks=["d1", "d8"])],
  [tap(START, "المس المربع الذي يقف عليه الوزير الأسود.", "Touche la case de la dame noire.", answers=["d8"], hint=("الوزير الأسود على مربع داكن.", "La dame noire est sur une case foncée."), why=("الوزير الأسود يبدأ في d8.", "La dame noire commence en d8.")),
   tap(START, "المس مربعًا يقف عليه حصان أبيض.", "Touche une case où se trouve un cavalier blanc.", answers=["b1", "g1"], hint=("الأحصنة بجانب القلعتين.", "Les cavaliers sont à côté des tours."), why=("الحصانان الأبيضان في b1 و g1.", "Les cavaliers blancs sont en b1 et g1.")),
   tap(START, "المس مربعًا تقف عليه قلعة سوداء.", "Touche une case où se trouve une tour noire.", answers=["a8", "h8"], hint=("القلاع في الزوايا.", "Les tours sont dans les coins."), why=("القلعتان السوداوان في a8 و h8.", "Les tours noires sont en a8 et h8."))],
  [Q("كم بيدقًا لدى كل لاعب؟", "Combien de pions a chaque joueur ?", [("6", "6"), ("8", "8"), ("10", "10")], 1, "8 بيادق لكل لاعب.", "8 pions par joueur."),
   Q("أين تقف القلاع؟", "Où se placent les tours ?", [("في الزوايا", "Dans les coins"), ("بجانب الملك", "À côté du roi"), ("أمام البيادق", "Devant les pions")], 0, "القلاع في زوايا الرقعة.", "Les tours sont dans les coins."),
   Q("الوزير الأبيض يبدأ على:", "La dame blanche commence sur :", [("e1", "e1"), ("d1", "d1"), ("c1", "c1")], 1, "الوزير على d1 والملك على e1.", "La dame est en d1 et le roi en e1.")]))
# 3 king ----------------------------------------------------------
KF = "4k3/8/8/8/3K4/8/8/8 w - - 0 1"
L.append(lesson("king", "pieces", 1, 3,
  T("الملك", "Le roi", "The king"),
  T("القطعة الأهم: تتحرك مربعًا واحدًا فقط.", "La pièce la plus importante : une seule case à la fois."),
  [step(KF, "الملك يتحرك مربعًا واحدًا في أي اتجاه: أمام، خلف، يمين، يسار، أو قطريًا. النقاط تبيّن حركاته.",
        "Le roi se déplace d’une case dans toutes les directions : devant, derrière, côtés, diagonales. Les points montrent ses coups.", show="d4"),
   step("8/8/8/3k4/8/3K4/8/8 w - - 0 1", "الملك لا يستطيع الاقتراب من الملك الآخر، لأن ذلك يضعه في كش. الملك الأبيض لا يقدر على c4 و d4 و e4.",
        "Le roi ne peut pas s’approcher du roi adverse, car il serait en échec. Le roi blanc ne peut pas aller en c4, d4, e4.", show="d3")],
  [tap(KF, "المس مربعًا يستطيع الملك الأبيض الذهاب إليه.", "Touche une case où le roi blanc peut aller.", frm="d4", hint=("مربع واحد حوله.", "Une case voisine."), why=("الملك يتحرك إلى أي مربع مجاور.", "Le roi va sur n’importe quelle case voisine.")),
   mv("4k3/8/8/4p3/3K4/8/8/8 w - - 0 1", "كُل البيدق الأسود بالملك.", "Capture le pion noir avec le roi.", accept=["Kxe5"], hint=("البيدق قطري من الملك.", "Le pion est en diagonale."), why=("الملك أكل البيدق على e5 لأن المربع غير محمي.", "Le roi prend le pion en e5 car il n’est pas protégé.")),
   mv(KF, "تقدّم بالملك مربعًا واحدًا إلى الصف الخامس.", "Avance le roi d’une case vers la 5e rangée.", accept=["Kc5", "Kd5", "Ke5"], hint=("الصف الخامس فوق الملك مباشرة.", "La 5e rangée est juste au-dessus."), why=("الملك يتحرك مربعًا واحدًا.", "Le roi bouge d’une seule case."))],
  [Q("كم مربعًا يتحرك الملك في الدور الواحد؟", "De combien de cases le roi se déplace-t-il ?", [("مربعًا واحدًا", "Une case"), ("مربعين", "Deux cases"), ("أي عدد", "Autant qu’il veut")], 0, "الملك بطيء: مربع واحد.", "Le roi est lent : une case."),
   Q("هل يمكن للملك أن يقف بجانب الملك الآخر؟", "Un roi peut-il se placer à côté de l’autre roi ?", [("نعم", "Oui"), ("لا", "Non")], 1, "هذا يعني أنه في كش، وهو ممنوع.", "Il serait en échec : c’est interdit."),
   Q("ماذا يحدث إذا أُسر الملك؟", "Que se passe-t-il si le roi est capturé ?", [("تنتهي اللعبة بالكش مات قبل ذلك", "La partie finit par échec et mat avant"), ("يتابع اللاعب", "Le joueur continue"), ("يعود الملك", "Le roi revient")], 0, "لا يُؤكل الملك أبدًا؛ تنتهي اللعبة بالكش مات.", "Le roi n’est jamais capturé : la partie s’arrête à l’échec et mat.")]))
# 4 queen ---------------------------------------------------------
QF = "4k3/8/8/8/3Q4/8/8/4K3 w - - 0 1"
L.append(lesson("queen", "pieces", 1, 4,
  T("الوزير", "La dame", "The queen"),
  T("أقوى قطعة: تتحرك كالقلعة والفيل معًا.", "La pièce la plus puissante : tour + fou."),
  [step(QF, "الوزير يتحرك أي عدد من المربعات في خط مستقيم: أفقيًا، عموديًا أو قطريًا، دون القفز فوق القطع.",
        "La dame se déplace d’autant de cases qu’elle veut en ligne droite : horizontale, verticale ou diagonale, sans sauter de pièce.", show="d4"),
   step("4k3/8/8/3p4/8/8/3Q4/4K3 w - - 0 1", "الوزير يأكل أول قطعة في طريقه، ولا يتخطاها. هنا يستطيع أكل البيدق على d5.",
        "La dame capture la première pièce rencontrée, sans la dépasser. Ici elle peut prendre le pion d5.", show="d2", arrows=["d2d5"])],
  [tap(QF, "المس مربعًا يستطيع الوزير الأبيض الذهاب إليه.", "Touche une case où la dame blanche peut aller.", frm="d4", hint=("أي خط مستقيم.", "N’importe quelle ligne droite."), why=("الوزير يجمع حركة القلعة والفيل.", "La dame combine tour et fou.")),
   mv("4k3/8/8/8/3Q2r1/8/8/4K3 w - - 0 1", "كُل القلعة السوداء بالوزير.", "Prends la tour noire avec la dame.", accept=["Qxg4"], hint=("القلعة على نفس الصف.", "La tour est sur la même rangée."), why=("الوزير يتحرك أفقيًا ويأكل على g4.", "La dame glisse horizontalement et prend en g4.")),
   mv(QF, "ضع الملك الأسود في كش بالوزير.", "Mets le roi noir en échec avec la dame.", goal="check", hint=("ابحث عن عمود الملك الأسود.", "Regarde la colonne du roi noir."), why=("الوزير يهاجم الملك من بعيد.", "La dame attaque le roi à distance."))],
  [Q("الوزير يجمع حركة:", "La dame combine les mouvements de :", [("القلعة والفيل", "La tour et du fou"), ("الحصان والبيدق", "Le cavalier et du pion"), ("الملك فقط", "Du roi seulement")], 0, "قلعة + فيل = وزير.", "Tour + fou = dame."),
   Q("هل يقفز الوزير فوق القطع؟", "La dame saute-t-elle par-dessus les pièces ?", [("نعم", "Oui"), ("لا", "Non")], 1, "فقط الحصان يقفز.", "Seul le cavalier saute."),
   Q("ما اسم القطعة الأقوى؟", "Quelle est la pièce la plus forte ?", [("الوزير", "La dame"), ("الحصان", "Le cavalier"), ("البيدق", "Le pion")], 0, "الوزير أقوى قطعة.", "La dame est la plus forte.")]))
# 5 rook ----------------------------------------------------------
RF = "4k3/8/8/8/3R4/8/8/4K3 w - - 0 1"
L.append(lesson("rook", "pieces", 1, 5,
  T("القلعة", "La tour", "The rook"),
  T("تتحرك في خطوط مستقيمة: أفقيًا وعموديًا.", "Elle va en ligne droite : horizontale et verticale."),
  [step(RF, "القلعة تتحرك أفقيًا أو عموديًا، أي عدد من المربعات، لكن ليس قطريًا.",
        "La tour se déplace horizontalement ou verticalement, d’autant de cases qu’on veut, jamais en diagonale.", show="d4"),
   step("4k3/8/8/3p4/3R4/3P4/8/4K3 w - - 0 1", "القلعة لا تقفز. هنا بيدق أسود أمامها تستطيع أكله، وبيدق أبيض خلفها يمنعها.",
        "La tour ne saute pas. Un pion noir devant elle peut être pris, un pion blanc derrière la bloque.", show="d4")],
  [tap("4k3/8/8/3p4/3R4/3P4/8/4K3 w - - 0 1", "المس مربعًا تستطيع القلعة الذهاب إليه.", "Touche une case où la tour peut aller.", frm="d4", hint=("أفقيًا أو عموديًا.", "Horizontalement ou verticalement."), why=("القلعة لا تتخطى القطع.", "La tour ne passe pas par-dessus les pièces.")),
   mv("4k3/8/8/3p4/3R4/3P4/8/4K3 w - - 0 1", "كُل البيدق الأسود بالقلعة.", "Prends le pion noir avec la tour.", accept=["Rxd5"], hint=("إلى الأمام مباشرة.", "Tout droit devant."), why=("القلعة أكلت على d5.", "La tour prend en d5.")),
   mv(RF, "اعمل كش للملك الأسود بالقلعة.", "Fais échec au roi noir avec la tour.", goal="check", hint=("العمود e أو الصف 8.", "Colonne e ou rangée 8."), why=("القلعة تهاجم الملك على خط مستقيم.", "La tour attaque le roi en ligne."))],
  [Q("القلعة تتحرك:", "La tour se déplace :", [("قطريًا", "En diagonale"), ("أفقيًا وعموديًا", "En ligne et colonne"), ("على شكل L", "En L")], 1, "القلعة: خطوط مستقيمة.", "Tour : lignes droites."),
   Q("أين تبدأ القلاع؟", "Où commencent les tours ?", [("الزوايا", "Dans les coins"), ("الوسط", "Au centre")], 0, "في زوايا الرقعة.", "Dans les coins de l’échiquier."),
   Q("هل تقفز القلعة؟", "La tour saute-t-elle ?", [("نعم", "Oui"), ("لا", "Non")], 1, "لا تقفز، إلا في حالة التبييت (مع الملك).", "Non, sauf lors du roque (avec le roi).")]))
# 6 bishop --------------------------------------------------------
BF = "6k1/8/8/8/4B3/8/8/4K3 w - - 0 1"
L.append(lesson("bishop", "pieces", 1, 6,
  T("الفيل", "Le fou", "The bishop"),
  T("يتحرك قطريًا ويبقى على لون واحد.", "Il va en diagonale et reste sur sa couleur."),
  [step(BF, "الفيل يتحرك قطريًا أي عدد من المربعات. لا يقفز فوق القطع.",
        "Le fou se déplace en diagonale, d’autant de cases qu’on veut. Il ne saute pas.", show="e4"),
   step(BF, "كل فيل يبقى طوال المباراة على لون واحد: فيل المربعات الفاتحة وفيل المربعات الداكنة. لذلك لكل لاعب فيلان.",
        "Chaque fou reste toute la partie sur une même couleur : fou des cases claires et fou des cases foncées. Chaque joueur en a deux.", show="e4", marks=["e4"])],
  [tap(BF, "المس مربعًا يستطيع الفيل الذهاب إليه.", "Touche une case où le fou peut aller.", frm="e4", hint=("قطريًا فقط.", "Seulement en diagonale."), why=("الفيل يتحرك على القطر.", "Le fou suit les diagonales.")),
   mv("6k1/8/5p2/8/3B4/8/8/4K3 w - - 0 1", "كُل البيدق الأسود بالفيل.", "Prends le pion noir avec le fou.", accept=["Bxf6"], hint=("البيدق على نفس القطر.", "Le pion est sur la même diagonale."), why=("الفيل أكل على f6.", "Le fou prend en f6.")),
   mv(BF, "اعمل كش للملك الأسود بالفيل.", "Fais échec au roi noir avec le fou.", goal="check", hint=("اذهب إلى قطر g8.", "Va sur une diagonale de g8."), why=("الفيل يهاجم الملك قطريًا.", "Le fou attaque le roi en diagonale."))],
  [Q("الفيل يتحرك:", "Le fou se déplace :", [("قطريًا", "En diagonale"), ("عموديًا", "Verticalement"), ("كالحصان", "Comme le cavalier")], 0, "الفيل قطري.", "Le fou est diagonal."),
   Q("هل يغيّر الفيل لون مربعاته؟", "Un fou change-t-il de couleur de case ?", [("نعم", "Oui"), ("لا", "Non")], 1, "يبقى دائمًا على نفس اللون.", "Il reste toujours sur la même couleur."),
   Q("كم فيلًا لكل لاعب؟", "Combien de fous par joueur ?", [("1", "1"), ("2", "2"), ("4", "4")], 1, "فيلان: فاتح وداكن.", "Deux fous : clair et foncé.")]))
# 7 knight --------------------------------------------------------
NF = "4k3/8/8/8/3N4/8/8/4K3 w - - 0 1"
L.append(lesson("knight", "pieces", 1, 7,
  T("الحصان", "Le cavalier", "The knight"),
  T("الوحيد الذي يقفز: حركة على شكل حرف L.", "Le seul qui saute : un mouvement en L."),
  [step(NF, "الحصان يتحرك على شكل L: مربعان في اتجاه ثم مربع في اتجاه عمودي عليه. هذه كل حركاته الممكنة.",
        "Le cavalier se déplace en L : deux cases dans une direction puis une case à angle droit. Voici tous ses coups.", show="d4"),
   step(START, "الحصان يستطيع القفز فوق القطع الأخرى. في البداية يخرج الحصان من b1 إلى a3 أو c3.",
        "Le cavalier peut sauter par-dessus les autres pièces. Au départ, le cavalier b1 peut aller en a3 ou c3.", show="b1")],
  [tap(START, "المس مربعًا يستطيع الحصان g1 الذهاب إليه.", "Touche une case où le cavalier g1 peut aller.", frm="g1", hint=("يقفز فوق البيادق.", "Il saute par-dessus les pions."), why=("من g1 يستطيع الحصان الذهاب إلى f3 أو h3 فقط، لأن e2 محتل بقطعة من فريقه.", "Depuis g1, le cavalier va en f3 ou h3 seulement : e2 est occupée par un de ses pions.")),
   mv("4k3/8/8/5p2/3N4/8/8/4K3 w - - 0 1", "كُل البيدق الأسود بالحصان.", "Prends le pion noir avec le cavalier.", accept=["Nxf5"], hint=("مربعان إلى اليمين ومربع للأعلى.", "Deux cases à droite et une en haut."), why=("حركة L من d4 إلى f5.", "Un L de d4 à f5.")),
   mv("4k3/8/8/3N4/8/8/8/4K3 w - - 0 1", "اعمل كش للملك الأسود بالحصان.", "Fais échec au roi noir avec le cavalier.", goal="check", hint=("اذهب إلى c7 أو f6.", "Va en c7 ou f6."), why=("الحصان يهاجم e8 من c7 أو f6.", "Le cavalier attaque e8 depuis c7 ou f6."))],
  [Q("حركة الحصان تشبه حرف:", "Le mouvement du cavalier ressemble à la lettre :", [("L", "L"), ("T", "T"), ("X", "X")], 0, "مربعان ومربع.", "Deux cases puis une."),
   Q("هل يقفز الحصان فوق القطع؟", "Le cavalier saute-t-il ?", [("نعم", "Oui"), ("لا", "Non")], 0, "هو الوحيد الذي يقفز.", "C’est le seul qui saute."),
   Q("كم حركة للحصان في وسط الرقعة؟", "Combien de coups a un cavalier au centre ?", [("4", "4"), ("8", "8"), ("12", "12")], 1, "8 حركات.", "8 coups.")]))
# 8 pawn ----------------------------------------------------------
L.append(lesson("pawn", "pieces", 1, 8,
  T("البيدق", "Le pion", "The pawn"),
  T("يتقدم للأمام ويأكل قطريًا.", "Il avance tout droit et prend en diagonale."),
  [step(START, "البيدق يتقدم مربعًا واحدًا للأمام. في أول حركة له يمكنه التقدم مربعين. لا يرجع إلى الخلف أبدًا.",
        "Le pion avance d’une case. À son premier coup il peut avancer de deux cases. Il ne recule jamais.", show="e2"),
   step("4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1", "البيدق يأكل قطريًا فقط، وليس إلى الأمام. هنا يستطيع البيدق e4 أكل d5.",
        "Le pion capture seulement en diagonale, pas devant lui. Ici le pion e4 peut prendre d5.", show="e4", arrows=["e4d5"]),
   step("4k3/8/8/4p3/4P3/8/8/4K3 w - - 0 1", "البيدق لا يستطيع التقدم إذا كانت هناك قطعة أمامه مباشرة.",
        "Un pion ne peut pas avancer si une pièce se trouve juste devant lui.", show="e4")],
  [tap(START, "المس مربعًا يستطيع بيدق e2 الذهاب إليه.", "Touche une case où le pion e2 peut aller.", frm="e2", hint=("مربع أو مربعان للأمام.", "Une ou deux cases devant."), why=("e3 أو e4.", "e3 ou e4.")),
   mv("4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1", "كُل البيدق الأسود.", "Prends le pion noir.", accept=["exd5"], hint=("البيدق يأكل قطريًا.", "Le pion prend en diagonale."), why=("e4 يأكل d5 قطريًا.", "e4 prend d5 en diagonale.")),
   mv(START, "حرّك أي بيدق مربعين إلى الأمام.", "Avance un pion de deux cases.", accept=["a4", "b4", "c4", "d4", "e4", "f4", "g4", "h4"], hint=("في أول حركة فقط.", "Seulement au premier coup."), why=("أول حركة للبيدق يمكن أن تكون مربعين.", "Le premier coup du pion peut être de deux cases."))],
  [Q("البيدق يأكل:", "Le pion capture :", [("للأمام", "Devant lui"), ("قطريًا", "En diagonale"), ("للخلف", "Derrière")], 1, "قطريًا فقط.", "Seulement en diagonale."),
   Q("هل يرجع البيدق؟", "Le pion peut-il reculer ?", [("نعم", "Oui"), ("لا", "Non")], 1, "لا يرجع أبدًا.", "Jamais."),
   Q("كم مربعًا في أول حركة؟", "Combien de cases au premier coup ?", [("1 فقط", "1 seulement"), ("1 أو 2", "1 ou 2"), ("3", "3")], 1, "مربع أو مربعان.", "Une ou deux.")]))
# 9 capture -------------------------------------------------------
L.append(lesson("capture", "pieces", 1, 9,
  T("الأكل", "La prise", "Capturing"),
  T("كيف نأكل قطعة الخصم؟", "Comment prendre une pièce adverse ?"),
  [step("4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1", "نأكل قطعة الخصم بوضع قطعتنا على مربعها. تُزال القطعة المأكولة من الرقعة.",
        "On prend une pièce adverse en posant notre pièce sur sa case. La pièce prise quitte l’échiquier.", arrows=["e4d5"]),
   step("4k3/8/8/8/8/8/3P4/3RK3 w - - 0 1", "لا نأكل قطعنا. هنا القلعة لا تستطيع أكل البيدق الأبيض أو الملك. وعمومًا الأكل اختياري ما عدا ما يفرضه الكش.",
        "On ne prend pas ses propres pièces. Ici la tour ne peut pas prendre son pion ni son roi. La prise est facultative, sauf pour sortir d’un échec.", show="d1")],
  [mv("4k3/8/8/8/3q4/8/8/3RK3 w - - 0 1", "كُل وزير الخصم.", "Prends la dame adverse.", goal="capture", hint=("القلعة على نفس العمود.", "La tour est sur la même colonne."), why=("القلعة أكلت الوزير على d4.", "La tour prend la dame en d4.")),
   mv("4k3/8/8/2n5/8/4B3/8/4K3 w - - 0 1", "كُل الحصان الأسود.", "Prends le cavalier noir.", accept=["Bxc5"], hint=("قطريًا.", "En diagonale."), why=("الفيل أكل على c5.", "Le fou prend en c5.")),
   tap("4k3/8/8/8/8/8/3P4/3RK3 w - - 0 1", "المس مربعًا تستطيع القلعة d1 الذهاب إليه.", "Touche une case où la tour d1 peut aller.", frm="d1", hint=("الملك والبيدق يمنعانها.", "Le roi et le pion la bloquent."), why=("لا تقفز، ولا تأكل قطعها.", "Elle ne saute pas et ne prend pas ses pièces."))],
  [Q("ماذا يحدث للقطعة المأكولة؟", "Que devient la pièce prise ?", [("تُزال من الرقعة", "Elle est retirée"), ("تعود لصاحبها", "Elle revient à son propriétaire")], 0, "تخرج من اللعبة.", "Elle sort de la partie."),
   Q("هل نأكل قطعنا؟", "Peut-on prendre ses propres pièces ?", [("نعم", "Oui"), ("لا", "Non")], 1, "ممنوع.", "Interdit."),
   Q("هل يمكن أكل الملك؟", "Peut-on capturer le roi ?", [("نعم", "Oui"), ("لا، هناك كش مات", "Non, il y a échec et mat")], 1, "اللعبة تنتهي بالكش مات.", "La partie se termine par échec et mat.")]))
# 10 check --------------------------------------------------------
CK = "4k3/8/8/8/8/8/8/4RK2 b - - 0 1"
L.append(lesson("check", "rules", 1, 10,
  T("الكش", "L’échec", "Check"),
  T("الملك مهدَّد: يجب إنقاذه فورًا.", "Le roi est menacé : il faut réagir."),
  [step(CK, "عندما تهدد قطعة الملك نقول «كش». الملك الأسود هنا في كش من القلعة.",
        "Quand une pièce menace le roi on dit « échec ». Le roi noir est en échec de la tour.", arrows=["e1e8"], expect="check"),
   step("3qk3/8/8/8/8/8/8/4RK2 b - - 0 1", "هناك 3 طرق للخروج من الكش: 1) تحريك الملك، 2) وضع قطعة في الطريق، 3) أكل القطعة المهاجمة.",
        "Trois façons de parer un échec : 1) déplacer le roi, 2) s’interposer, 3) capturer la pièce attaquante.", arrows=["d8e7"], expect="check")],
  [mv(CK, "حرّك الملك الأسود ليخرج من الكش.", "Déplace le roi noir pour sortir de l’échec.", accept=["Kd8", "Kf8", "Kd7", "Kf7"], hint=("ليس على العمود e.", "Pas sur la colonne e."), why=("الملك ابتعد عن خط القلعة.", "Le roi a quitté la ligne de la tour.")),
   mv("3qk3/8/8/8/8/8/8/4RK2 b - - 0 1", "ضع الوزير في طريق القلعة.", "Interpose la dame.", accept=["Qe7"], hint=("الوزير يتحرك قطريًا.", "La dame va en diagonale."), why=("Qe7 يحجب الكش.", "Qe7 bloque l’échec.")),
   mv("4k3/8/8/8/8/8/4q3/4RK2 w - - 0 1", "اخرج من الكش بأكل الوزير.", "Sors de l’échec en prenant la dame.", accept=["Rxe2", "Kxe2"], hint=("الوزير بجانب القلعة.", "La dame est à côté de la tour."), why=("أكل المهاجم يحل المشكلة.", "Prendre l’attaquant règle le problème."))],
  [Q("ماذا نقول عندما يُهدَّد الملك؟", "Que dit-on quand le roi est menacé ?", [("كش", "Échec"), ("مات", "Mat"), ("بات", "Pat")], 0, "الكش = تهديد.", "Échec = menace."),
   Q("كم طريقة للخروج من الكش؟", "Combien de façons de parer un échec ?", [("1", "1"), ("3", "3"), ("5", "5")], 1, "تحريك الملك، الحجب، الأكل.", "Déplacer, interposer, capturer."),
   Q("هل يمكنك ترك ملكك في كش؟", "Peut-on laisser son roi en échec ?", [("نعم", "Oui"), ("لا", "Non")], 1, "يجب الخروج من الكش فورًا.", "Il faut sortir de l’échec tout de suite.")]))
# 11 checkmate ----------------------------------------------------
L.append(lesson("checkmate", "rules", 1, 11,
  T("الكش مات", "L’échec et mat", "Checkmate"),
  T("لا مهرب: انتهت المباراة.", "Pas d’issue : la partie est gagnée."),
  [step("R5k1/5ppp/8/8/8/8/8/4K3 b - - 0 1", "الكش مات: الملك في كش ولا يوجد أي حل (لا تحريك، لا حجب، لا أكل). من يعمل الكش مات يفوز.",
        "Échec et mat : le roi est en échec et aucune parade n’existe. Celui qui mate gagne.", arrows=["a8g8"], expect="checkmate"),
   step("r1bqkb1r/pppp1Qpp/2n2n2/4p3/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 0 4", "مات الراعي الشهير: الوزير على f7 مدعوم بالفيل c4، فلا يستطيع الملك أكله.",
        "Le mat du berger : la dame en f7 est protégée par le fou c4, le roi ne peut pas la prendre.", arrows=["f7e8", "c4f7"], expect="checkmate")],
  [mv("6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1", "اعمل كش مات في نقلة واحدة.", "Mate en un coup.", goal="mate", hint=("الصف الأخير.", "La dernière rangée."), why=("القلعة على a8 والبيادق تحجب الملك.", "Ra8 : les pions bloquent leur propre roi.")),
   mv("7k/8/6K1/8/8/8/8/Q7 w - - 0 1", "اعمل كش مات بالوزير.", "Mate avec la dame.", goal="mate", hint=("الصف 8 أو العمود h.", "Rangée 8 ou colonne h."), why=("الملك الأبيض يحرس g7 و h7.", "Le roi blanc contrôle g7 et h7.")),
   mv("5k2/8/5K2/8/8/8/8/7R w - - 0 1", "اعمل كش مات بالقلعة.", "Mate avec la tour.", goal="mate", hint=("الصف الثامن.", "La huitième rangée."), why=("Rh8# والملك الأبيض يغطي الباقي.", "Rh8# et le roi blanc couvre le reste."))],
  [Q("متى تنتهي المباراة بالكش مات؟", "Quand la partie finit-elle par mat ?", [("الملك في كش ولا حل", "Roi en échec sans parade"), ("نفقد وزيرًا", "On perd la dame")], 0, "لا حل = كش مات.", "Pas de parade = mat."),
   Q("من يفوز؟", "Qui gagne ?", [("من عمل الكش مات", "Celui qui mate"), ("الأقوى مادة", "Celui qui a le plus de matériel")], 0, "اللاعب الذي يعمل الكش مات.", "Celui qui donne le mat."),
   Q("كم نقلة في مات الراعي؟", "Combien de coups pour le mat du berger ?", [("4 للأبيض", "4 pour les Blancs"), ("10", "10")], 0, "رباعي: e4، Bc4، Qh5، Qxf7#.", "Quatre : e4, Fc4, Dh5, Dxf7#.")]))
# 12 stalemate ----------------------------------------------------
L.append(lesson("stalemate", "rules", 2, 12,
  T("البات (التعادل)", "Le pat", "Stalemate"),
  T("لا حركة قانونية والملك ليس في كش: تعادل.", "Aucun coup légal sans échec : nulle."),
  [step("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1", "البات: دور اللاعب، ملكه ليس في كش، ولكن لا توجد له أي حركة قانونية. النتيجة تعادل!",
        "Le pat : c’est au joueur de jouer, son roi n’est pas en échec, mais il n’a aucun coup légal. Résultat : nulle !", arrows=["f7g8"], expect="stalemate"),
   step("7k/8/5KQ1/8/8/8/8/8 b - - 0 1", "احذر: أحيانًا يحوّل الوزير الفوز إلى تعادل. هنا Qg6؟؟ يعطي بات.",
        "Attention : on transforme parfois une victoire en nulle. Ici Dg6 ?? donne pat.", expect="stalemate")],
  [mv("k7/2Q5/2K5/8/8/8/8/8 w - - 0 1", "اعمل كش مات دون أن تعمل بات.", "Mate sans faire pat.", accept=["Qb7#"], hint=("اجعل الملك الأبيض يحمي الوزير.", "Fais protéger la dame par le roi."), why=("Qb7# مدعوم من الملك c6.", "Db7# protégée par le roi c6.")),
   mv("7k/8/5K2/8/8/8/8/6Q1 w - - 0 1", "اعمل كش مات، وليس بات.", "Fais mat, pas pat.", accept=["Qg7#"], hint=("ضع الوزير بجانب الملك محميًا.", "Place la dame protégée près du roi."), why=("Qg7# صحيح، أما Qg6 فبات.", "Qg7# gagne, Qg6 donne pat.")),
   mv("k7/8/1K6/8/8/8/8/7Q w - - 0 1", "اعمل كش مات في نقلة.", "Mate en un coup.", goal="mate", hint=("الوزير إلى الصف الثامن.", "La dame sur la huitième rangée."), why=("هناك نقلة تعمل مات.", "Un coup donne mat."))],
  [Q("البات هو:", "Le pat c’est :", [("فوز", "Une victoire"), ("تعادل", "Une nulle"), ("خسارة", "Une défaite")], 1, "تعادل.", "Une nulle."),
   Q("في البات الملك:", "Au pat, le roi est :", [("في كش", "En échec"), ("ليس في كش", "Pas en échec")], 1, "ليس في كش.", "Pas en échec."),
   Q("لتجنّب البات:", "Pour éviter le pat :", [("اترك للخصم حركة", "Laisse un coup à l’adversaire"), ("أسرع", "Joue vite")], 0, "إذا كان الفوز قريبًا انتبه.", "Fais attention quand tu es proche de la victoire.")]))
# 13 castling -----------------------------------------------------
CF = "r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1"
L.append(lesson("castling", "rules", 2, 13,
  T("التبييت", "Le roque", "Castling"),
  T("نقلة خاصة: الملك والقلعة معًا.", "Un coup spécial : roi et tour ensemble."),
  [step(CF, "التبييت: الملك يتحرك مربعين نحو القلعة، والقلعة تقفز إلى الجهة الأخرى منه. يحمي الملك ويفعّل القلعة.",
        "Le roque : le roi avance de deux cases vers la tour, et la tour passe de l’autre côté. Il protège le roi et active la tour.", show="e1"),
   step("r3k2r/8/8/8/8/8/8/R4RK1 b kq - 1 1", "هذا الوضع بعد التبييت القصير: الملك على g1 والقلعة على f1.",
        "Position après le petit roque : roi en g1, tour en f1.")],
  [mv(CF, "بيّت قصيرًا (جهة الملك).", "Fais le petit roque.", accept=["O-O"], hint=("حرّك الملك إلى g1.", "Joue le roi en g1."), why=("O-O: الملك g1 والقلعة f1.", "O-O : roi g1, tour f1.")),
   mv(CF, "بيّت طويلًا (جهة الوزير).", "Fais le grand roque.", accept=["O-O-O"], hint=("الملك إلى c1.", "Roi en c1."), why=("O-O-O: الملك c1 والقلعة d1.", "O-O-O : roi c1, tour d1.")),
   tap(CF, "المس مربعًا يمكن للملك الأبيض التبييت عليه.", "Touche une case où le roi blanc peut roquer.", answers=["g1", "c1"], hint=("مربعان على الجانبين.", "Deux cases de chaque côté."), why=("g1 أو c1.", "g1 ou c1."))],
  [Q("متى يمنع التبييت؟", "Quand le roque est-il interdit ?", [("إذا الملك في كش", "Si le roi est en échec"), ("دائمًا", "Toujours")], 0, "لا تبييت وأنت في كش أو إذا مررت بمربع مهدد.", "Pas de roque en échec ni en traversant une case attaquée."),
   Q("هل يمكن التبييت إذا تحرك الملك من قبل؟", "Peut-on roquer si le roi a déjà bougé ?", [("نعم", "Oui"), ("لا", "Non")], 1, "لا.", "Non."),
   Q("كم مربعًا يتحرك الملك في التبييت؟", "De combien le roi bouge-t-il au roque ?", [("1", "1"), ("2", "2"), ("3", "3")], 1, "مربعان.", "Deux cases.")]))
# 14 en passant ---------------------------------------------------
EP = "rnbqkbnr/1pp1pppp/p7/3pP3/8/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 3"
L.append(lesson("enpassant", "rules", 2, 14,
  T("الأكل بالمرور", "La prise en passant", "En passant"),
  T("قاعدة خاصة بالبيادق.", "Une règle spéciale pour les pions."),
  [step(EP, "الأسود قفز ببيدقه مربعين إلى d5 بجانب بيدقنا e5. نستطيع الأكل كأنه تقدم مربعًا واحدًا فقط.",
        "Noir vient d’avancer son pion de deux cases en d5, à côté de notre pion e5. On peut le prendre comme s’il n’avait avancé que d’une case.", arrows=["e5d6"]),
   step(EP, "الشرط: فورًا في النقلة التي تلي القفز، وإلا ضاعت الفرصة.", "Condition : tout de suite après l’avance de deux cases, sinon le droit disparaît.")],
  [mv(EP, "كُل بيدق d5 بالمرور.", "Prends le pion d5 en passant.", accept=["exd6"], hint=("البيدق يذهب إلى d6.", "Le pion va en d6."), why=("exd6 e.p.", "exd6 e.p.")),
   mv("4k3/8/8/8/3pP3/8/8/4K3 b - e3 0 1", "كُل بيدق e4 بالمرور.", "Prends le pion e4 en passant.", accept=["dxe3"], hint=("البيدق الأسود يذهب إلى e3.", "Le pion noir va en e3."), why=("dxe3 e.p.", "dxe3 e.p.")),
   tap(EP, "المس المربع الذي يصل إليه بيدقنا بعد الأكل بالمرور.", "Touche la case d’arrivée du pion.", answers=["d6"], hint=("خلف بيدق الخصم.", "Derrière le pion adverse."), why=("d6.", "d6."))],
  [Q("الأكل بالمرور يكون ضد:", "La prise en passant se fait contre :", [("بيدق", "Un pion"), ("حصان", "Un cavalier")], 0, "ضد بيدق فقط.", "Contre un pion seulement."),
   Q("متى؟", "Quand ?", [("مباشرة بعد القفز", "Tout de suite après"), ("في أي وقت", "À tout moment")], 0, "مباشرة.", "Immédiatement."),
   Q("بيدق الخصم قفز:", "Le pion adverse a avancé de :", [("مربعين", "Deux cases"), ("مربعًا", "Une case")], 0, "مربعين.", "Deux cases.")]))
# 15 promotion ----------------------------------------------------
PF = "8/P6k/8/8/8/8/8/K7 w - - 0 1"
L.append(lesson("promotion", "rules", 2, 15,
  T("ترقية البيدق", "La promotion", "Promotion"),
  T("البيدق الذي يصل للنهاية يتحول.", "Le pion qui arrive au bout se transforme."),
  [step(PF, "عندما يصل البيدق إلى آخر صف يتحول إلى وزير أو قلعة أو فيل أو حصان (وليس ملكًا). في الغالب نختار الوزير.",
        "Quand un pion atteint la dernière rangée il devient dame, tour, fou ou cavalier (pas roi). On choisit presque toujours la dame.", arrows=["a7a8"]),
   step("8/8/8/8/8/6k1/p7/7K b - - 0 1", "هذا ينطبق على الأسود أيضًا: بيدق a2 على وشك الترقية.", "Cela vaut aussi pour Noir : le pion a2 va promouvoir.", arrows=["a2a1"])],
  [mv(PF, "رقِّ البيدق إلى وزير.", "Promeus le pion en dame.", accept=["a8=Q"], hint=("حرّك البيدق إلى a8.", "Joue le pion en a8."), why=("a8=Q.", "a8=Q.")),
   mv("8/8/8/8/8/6k1/p7/7K b - - 0 1", "رقِّ البيدق الأسود إلى وزير.", "Promeus le pion noir en dame.", accept=["a1=Q"], hint=("a1.", "a1."), why=("a1=Q.", "a1=Q.")),
   mv(PF, "رقِّ البيدق إلى حصان.", "Promeus le pion en cavalier.", accept=["a8=N"], hint=("اختر الحصان.", "Choisis le cavalier."), why=("a8=N.", "a8=N."))],
  [Q("إلى ماذا لا يمكن ترقية البيدق؟", "En quoi un pion ne peut-il pas promouvoir ?", [("ملك", "Roi"), ("وزير", "Dame")], 0, "لا يتحول إلى ملك.", "Pas en roi."),
   Q("أين تحدث الترقية؟", "Où a lieu la promotion ?", [("آخر صف", "Dernière rangée"), ("الوسط", "Au centre")], 0, "آخر صف.", "Dernière rangée."),
   Q("أفضل اختيار غالبًا:", "Le meilleur choix en général :", [("الوزير", "La dame"), ("البيدق", "Le pion")], 0, "الوزير.", "La dame.")]))
# 16 draws --------------------------------------------------------
L.append(lesson("draws", "rules", 2, 16,
  T("حالات التعادل", "Les règles de nulle", "Draw rules"),
  T("خمس طرق ينتهي بها الشطرنج بالتعادل.", "Cinq façons de faire nulle."),
  [step("8/8/8/4k3/8/3K4/8/8 w - - 0 1", "مادة غير كافية: ملك ضد ملك لا يمكن فيه الكش مات. تعادل.",
        "Matériel insuffisant : roi contre roi, aucun mat possible. Nulle.", expect="draw"),
   step("8/8/8/4k3/8/3K1B2/8/8 w - - 0 1", "ملك وفيل ضد ملك أيضًا لا يكفي. الطرق الأخرى: البات، تكرار الوضع 3 مرات، 50 نقلة دون أكل أو تحريك بيدق، واتفاق اللاعبين.",
        "Roi + fou contre roi ne suffit pas non plus. Autres cas : pat, triple répétition, 50 coups sans prise ni coup de pion, accord mutuel.", expect="draw")],
  [mv("k7/2Q5/2K5/8/8/8/8/8 w - - 0 1", "لا تعمل تعادلًا: اعمل كش مات.", "Ne fais pas nulle : fais mat.", accept=["Qb7#"], hint=("اجعل الوزير محميًا.", "Protège la dame."), why=("Qb7#.", "Db7#.")),
   tap("8/8/8/4k3/8/3K1B2/8/8 w - - 0 1", "المس مربعًا يمكن للفيل الذهاب إليه.", "Touche une case où le fou peut aller.", frm="f3", hint=("قطريًا.", "En diagonale."), why=("الفيل قطري.", "Le fou va en diagonale.")),
   mv("k7/8/1K6/8/8/8/8/7Q w - - 0 1", "اعمل مات بدل التعادل.", "Fais mat plutôt que nulle.", goal="mate", hint=("الوزير إلى الصف الثامن.", "La dame sur la huitième rangée."), why=("هناك مات في نقلة.", "Un mat en un coup existe."))],
  [Q("كم طريقة للتعادل (المذكورة)؟", "Combien de causes de nulle (listées) ?", [("5", "5"), ("2", "2")], 0, "بات، مادة غير كافية، تكرار، 50 نقلة، اتفاق.", "Pat, matériel, répétition, 50 coups, accord."),
   Q("تكرار الوضع:", "Répétition de la position :", [("3 مرات", "3 fois"), ("10 مرات", "10 fois")], 0, "3 مرات.", "3 fois."),
   Q("ملك وفيل ضد ملك:", "Roi + fou contre roi :", [("تعادل", "Nulle"), ("فوز", "Gain")], 0, "تعادل.", "Nulle.")]))
# 17 legal / illegal ----------------------------------------------
L.append(lesson("legal", "rules", 2, 17,
  T("الحركات القانونية وغير القانونية", "Coups légaux et illégaux", "Legal and illegal moves"),
  T("لا تترك ملكك في كش.", "Ne laisse jamais ton roi en échec."),
  [step("4r1k1/8/8/8/8/8/4B3/4K3 w - - 0 1", "الفيل e2 «مقيَّد» (pinned): إذا تحرك سيصبح ملكنا في كش من القلعة e8. لذلك لا يملك أي حركة قانونية.",
        "Le fou e2 est « cloué » : s’il bouge, notre roi sera en échec de la tour e8. Il n’a donc aucun coup légal.", show="e2", arrows=["e8e1"]),
   step("4k3/8/8/8/8/3r4/8/4K3 w - - 0 1", "الملك لا يذهب إلى مربع مهدد. القلعة d3 تحرس d1 و d2.", "Le roi ne va pas sur une case attaquée. La tour d3 contrôle d1 et d2.", show="e1")],
  [tap("4k3/8/8/8/8/3r4/8/4K3 w - - 0 1", "المس مربعًا قانونيًا للملك.", "Touche une case légale pour le roi.", frm="e1", hint=("ليس d1 ولا d2.", "Pas d1 ni d2."), why=("الملك لا يدخل مربعًا مهددًا.", "Le roi n’entre pas sur une case attaquée.")),
   mv("4k3/8/8/8/8/8/4r3/4K3 w - - 0 1", "أنت في كش: اخرج منه.", "Tu es en échec : sors-en.", accept=["Kxe2", "Kd1", "Kf1"], hint=("أكل القلعة ممكن.", "Tu peux prendre la tour."), why=("أي حركة تنهي الكش.", "Tout coup qui pare l’échec.")),
   tap("4r1k1/8/8/8/8/8/4B3/4K3 w - - 0 1", "المس مربعًا قانونيًا للملك الأبيض.", "Touche une case légale pour le roi blanc.", frm="e1", hint=("بعيدًا عن العمود e.", "Loin de la colonne e."), why=("d1 و f1 و d2 و f2.", "d1, f1, d2, f2."))],
  [Q("هل يجوز ترك الملك في كش؟", "Peut-on laisser son roi en échec ?", [("لا", "Non"), ("نعم", "Oui")], 0, "ممنوع.", "Interdit."),
   Q("القطعة المقيَّدة:", "Une pièce clouée :", [("لا تتحرك لأنها تحمي الملك", "Ne peut pas bouger, elle protège le roi"), ("تتحرك بحرية", "Bouge librement")], 0, "تحمي الملك.", "Elle protège le roi."),
   Q("هل يذهب الملك إلى مربع مهدد؟", "Le roi va-t-il sur une case attaquée ?", [("لا", "Non"), ("نعم", "Oui")], 0, "ممنوع.", "Interdit.")]))

with open("src/content/fundamentals.json", "w", encoding="utf-8") as f:
    json.dump({"lessons": L}, f, ensure_ascii=False, indent=1)
print(len(L), "leçons")
