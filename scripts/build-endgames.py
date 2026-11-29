# -*- coding: utf-8 -*-
"""Génère src/content/endgames.json (finales). Vérifié par chess.js (vitest) + Stockfish (verify-lessons-engine.cjs)."""
import json
def T(ar, fr, en=None):
    d = {"ar": ar, "fr": fr}
    if en: d["en"] = en
    return d
def Q(q, opts, correct, why): return {"q": q, "options": opts, "correct": correct, "why": why}
L = []
def add(id, order, level, title, summary, steps, exercises, quiz):
    L.append({"id": id, "topic": "endgames", "level": level, "order": order, "title": title, "summary": summary,
              "steps": steps, "exercises": exercises, "quiz": quiz})
def S(fen, text, **kw):
    d = {"fen": fen, "text": text}; d.update(kw); return d
def mv(fen, accept, prompt, hint, why, goal="san", line=None):
    d = {"type": "move", "fen": fen, "goal": goal, "prompt": prompt, "hint": hint, "why": why}
    if goal == "san": d["accept"] = accept
    if line: d["line"] = line
    return d

# 1 Roi + dame contre roi
K1 = "k7/8/1K6/8/8/8/2Q5/8 w - - 0 1"
add("end-kq", 1, 1, T("الملك والوزير ضد الملك","Roi + dame contre roi"),
 T("أسهل كش مات: الوزير والملك يعملان معًا.","Le mat le plus simple : dame et roi coopèrent."),
 [S(K1, T("الوزير يحاصر الملك والملك الأبيض يقترب ليحمي الوزير. هنا الملك الأبيض على b6 يغطي a7 وb7.","La dame enferme le roi et le roi blanc s’approche pour la protéger. Ici le roi b6 couvre a7 et b7."), marks=["a7","b7"]),
  S("k7/2Q5/1K6/8/8/8/8/8 b - - 0 1", T("انتبه! Qc7؟ تعادل بالجمود (بات): الملك الأسود بلا نقلة وليس في كش.","Attention ! Dc7 ?? donne pat : le roi noir n’a aucun coup et n’est pas en échec."), expect="stalemate")],
 [mv(K1, ["Qc8#"], T("اعمل كش مات في نقلة واحدة (بدون بات!).","Mate en un coup (sans pat !)."), T("الوزير يعمل كش على الصف الثامن.","La dame donne échec sur la 8e rangée."), T("Qc8#: الملك محاصر بين الوزير والملك.","Dc8# : roi pris entre dame et roi."), "mate")],
 [Q(T("ما الخطر عند الكش مات بالوزير؟","Quel danger en mattant à la dame ?"),[T("البات (تعادل)","Le pat (nulle)"),T("خسارة الوزير","Perdre la dame"),T("لا خطر","Aucun")],0,T("لا تترك الملك بلا نقلة وهو ليس في كش.","Ne laisse pas le roi sans coup hors échec.")),
  Q(T("هل يكفي الوزير وحده للكش مات؟","La dame seule suffit-elle ?"),[T("لا، نحتاج الملك أيضًا","Non, il faut aussi le roi"),T("نعم","Oui"),T("فقط في الزاوية","Seulement au coin")],0,T("الملك يحمي الوزير ويغطي المربعات.","Le roi protège la dame et couvre des cases."))])

# 2 Roi + tour contre roi
K2 = "6k1/8/6K1/8/8/8/8/R7 w - - 0 1"
add("end-kr", 2, 1, T("الملك والرخ ضد الملك","Roi + tour contre roi"),
 T("نحصر الملك على حافة الرقعة ثم نعمل مات.","On pousse le roi au bord puis on mate."),
 [S(K2, T("الملك الأسود على الحافة والملك الأبيض يواجهه (المعارضة). الرخ يعمل كش على الصف الأخير.","Le roi noir est au bord et le roi blanc lui fait face (opposition). La tour donne échec sur la dernière rangée."), marks=["g6","g8"])],
 [mv(K2, ["Ra8#"], T("اعمل كش مات.","Donne mat."), T("الرخ إلى الصف الثامن.","Tour en 8e rangée."), T("الملك الأبيض يغطي f7 وg7 وh7.","Le roi blanc couvre f7, g7, h7."), "mate")],
 [Q(T("أين نعمل مات الرخ؟","Où mate-t-on à la tour ?"),[T("على الحافة","Au bord de l’échiquier"),T("في الوسط","Au centre"),T("لا يهم","Peu importe")],0,T("الحافة تقلل مربعات الهروب.","Le bord réduit les fuites.")),
  Q(T("ما دور ملكنا؟","Rôle de notre roi ?"),[T("يغطي المربعات ويحمي الرخ","Couvrir des cases et protéger la tour"),T("لا دور","Aucun"),T("الابتعاد","S’éloigner")],0,T("نحتاج تعاونًا.","Il faut coopérer."))])

# 3 Pat
K3 = "7k/8/5K2/6Q1/8/8/8/8 w - - 0 1"
add("end-stalemate", 3, 2, T("تجنب البات","Éviter le pat"),
 T("الأفضل ألا تحوّل الفوز إلى تعادل.","Ne transforme pas une victoire en nulle."),
 [S("7k/8/5K2/6Q1/8/8/8/8 w - - 0 1", T("هنا يوجد مات في نقلة واحدة، لكن نقلات أخرى تعطي بات.","Il y a un mat en un coup, mais d’autres coups donnent pat.")),
  S("7k/8/5KQ1/8/8/8/8/8 b - - 0 1", T("مثال خاطئ: بعد Qg6 يصبح الأسود في بات!","Contre-exemple : après Dg6, les Noirs sont pat !"), expect="stalemate")],
 [mv(K3, ["Qg7#"], T("اعمل كش مات في نقلة (احذر البات).","Mate en un coup (méfie-toi du pat)."), T("الوزير تذهب إلى g7 والملك يحميها.","La dame va en g7, protégée par le roi."), T("Qg7#: الوزير محمية بملك f6.","Dg7# : la dame est protégée par Rf6."), "mate")],
 [Q(T("ما البات؟","Qu’est-ce que le pat ?"),[T("لا نقلة قانونية والملك ليس في كش","Aucun coup légal, roi pas en échec"),T("كش مات","Un mat"),T("تضحية","Un sacrifice")],0,T("النتيجة تعادل.","Le résultat est nul.")),
  Q(T("كيف نتجنبه؟","Comment l’éviter ?"),[T("نترك للملك نقلة قبل المات","Laisser un coup au roi avant le mat"),T("نأكل كل القطع","Tout prendre"),T("نتجاهل","Ignorer")],0,T("تحقق دائمًا من نقلات الخصم.","Vérifie toujours les coups adverses."))])

# 4 Opposition
K4 = "4k3/8/4K3/4P3/8/8/8/8 w - - 0 1"
add("end-opposition", 4, 2, T("المعارضة","L’opposition"),
 T("الملكان وجهًا لوجه: من يتحرك يتراجع.","Rois face à face : qui doit bouger recule."),
 [S(K4, T("لدفع البيدق نحو التتويج، الملك يتقدم أمام بيدقه. بالمعارضة نجبر الملك الأسود على ترك المربعات المهمة.","Pour promouvoir, le roi passe devant son pion. Par l’opposition, on force le roi noir à céder les cases clés."), arrows=["e6d6"])],
 [mv(K4, ["Kf6","Kd6"], T("تقدّم بالملك ليدعم البيدق.","Avance le roi pour soutenir le pion."), T("الملك على الصف السادس يتحرك جانبًا.","Le roi sur la 6e rangée se décale."), T("Kd6 وKf6 يربحان (يفوزان بالمعارضة).","Rd6 et Rf6 gagnent (par l’opposition)."))],
 [Q(T("ماذا تعني المعارضة؟","Que signifie l’opposition ?"),[T("ملكان متقابلان بمربع فاصل","Rois face à face avec une case entre eux"),T("ملكان متجاوران","Rois collés"),T("ملك بلا بيدق","Roi sans pion")],0,T("من عليه الدور يتراجع.","Celui qui doit jouer cède.")),
  Q(T("متى نستعملها؟","Quand l’utiliser ?"),[T("في نهايات الملوك والبيادق","En finale roi + pions"),T("في الافتتاحية","À l’ouverture"),T("أبدًا","Jamais")],0,T("نهايات البيادق.","Finales de pions."))])

# 5 Lucena
K5 = "1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1"
add("end-lucena", 5, 3, T("وضعية لوسينا","La position de Lucena"),
 T("طريقة الجسر لتتويج البيدق في نهاية الرخ.","La méthode du « pont » en finale de tours."),
 [S(K5, T("البيدق على الصف السابع والملك أمامه لكن الرخ الأسود يقطع الشيكات. نبني «جسرًا» بالرخ على الصف الرابع.","Le pion est en 7e et le roi devant, mais la tour noire donne des échecs. On construit un « pont » avec la tour en 4e rangée."), arrows=["c1c4"])],
 [mv(K5, ["Rc4"], T("ابنِ الجسر بالرخ.","Construis le pont avec la tour."), T("الرخ إلى الصف الرابع.","Tour en 4e rangée."), T("Rc4 تحمي الملك من الكشات لاحقًا.","Tc4 protège le roi des échecs ensuite."))],
 [Q(T("ما هدف الجسر؟","But du pont ?"),[T("حجب كشات الرخ الأسود","Bloquer les échecs de la tour noire"),T("أكل الرخ","Prendre la tour"),T("إغلاق الملك","Enfermer le roi")],0,T("الكش يحتاج مكانًا.","L’échec doit pouvoir passer.")),
  Q(T("أين البيدق في لوسينا؟","Où est le pion ?"),[T("على الصف السابع","En 7e rangée"),T("الثاني","En 2e"),T("لا بيدق","Pas de pion")],0,T("قبل التتويج.","Avant la promotion."))])

# 6 Promotion
K6 = "8/4P1k1/8/8/8/8/8/K7 w - - 0 1"
add("end-promotion", 6, 1, T("تتويج البيدق","La promotion du pion"),
 T("البيدق الذي يصل للصف الأخير يتحول إلى قطعة.","Un pion qui atteint la dernière rangée se transforme."),
 [S(K6, T("البيدق على الصف السابع يتحول عند وصوله إلى الصف الثامن، وغالبًا نختار الوزير.","Le pion en 7e rangée se transforme en arrivant en 8e ; on choisit presque toujours la dame."), arrows=["e7e8"])],
 [mv(K6, ["e8=Q"], T("توّج البيدق بوزير.","Promouvoir le pion en dame."), T("البيدق يتقدم إلى e8.","Le pion avance en e8."), T("الوزير أقوى قطعة.","La dame est la pièce la plus forte."))],
 [Q(T("إلى ماذا يتحول البيدق عادةً؟","En quoi promeut-on le plus souvent ?"),[T("وزير","Dame"),T("بيدق","Pion"),T("ملك","Roi")],0,T("الوزير.","La dame.")),
  Q(T("هل يمكن أن يتحول إلى ملك؟","Peut-on promouvoir en roi ?"),[T("لا","Non"),T("نعم","Oui"),T("أحيانًا","Parfois")],0,T("ممنوع.","Interdit."))])

json.dump({"lessons": L}, open("src/content/endgames.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(L), "leçons")
