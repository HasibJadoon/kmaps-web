-- سمو's memory pictures, plain (owner, 2026-12-03: "aesthetics on data are bad", "fix سمو data"): each a short title,
-- its key word in the bar's Arabic slot, a first sentence in plain English with no Arabic in it (the bar's line), the rest
-- the story behind "What each one means". The Basra/Kufa story is part V's own section, so no picture repeats it.
UPDATE ar_ling_learn_memlet SET title_en = 'What is above you', lemma_ar = 'سَمَاء',
  body_en = 'Whatever stands high above you and covers you is a sky. A roof, a cloud, the rain that falls from it, even a horse''s back are each called سَمَاء (ابن فارس، الراغب). الطبري on 2:22: «anything above another thing is a sky for what is under it».'
WHERE root_norm = 'سمو' AND title_en = 'Something that stands up high';

UPDATE ar_ling_learn_memlet SET title_en = 'A name lifts you', lemma_ar = 'اسْم',
  body_en = 'A name lifts a person out of the crowd so that they are known. الراغب: الاسم comes from السُّمُوّ, height, because it raises the memory of the one named. On 1:1, الزمخشري: naming raises up the one named; الآلوسي: it lifts a thing from being hidden to being seen.'
WHERE root_norm = 'سمو' AND title_en = 'Two stories of one word, اسم';

UPDATE ar_ling_learn_memlet SET title_en = 'Sky, name, namesake', lemma_ar = 'سَمَاء · اسْم · سَمِيّ',
  body_en = 'One root gives three words: the sky, the name, and the namesake. سَمِيّ is the one who bears the same name (الجوهري). 19:65 asks «do you know any سَمِيّ of His?»: no one shares His name. And بِسْمِ اللَّهِ, the first words of the Qurʾān, say «by the raised-up name of God».'
WHERE root_norm = 'سمو' AND title_en = 'Sky, name, namesake';
